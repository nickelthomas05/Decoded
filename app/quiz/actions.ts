"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addDays, feedDate } from "@/lib/dates";
import { getViewer, latestFeedDate } from "@/lib/data";
import { pickDailyQuiz } from "@/lib/feed";
import { nextStreak } from "@/lib/streak";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export type QuestionResult = { id: string; chosen: number; answer_index: number; correct: boolean; explanation: string };
export type QuizResult =
  | { ok: true; score: number; total: number; streak: number | null; results: QuestionResult[] }
  | { ok: false; error: string };

const Answers = z.record(z.string().uuid(), z.number().int().min(0).max(3));

/** Grade today's quiz on the server, save the attempt, and update the streak. */
export async function submitQuiz(raw: Record<string, number>): Promise<QuizResult> {
  const parsed = Answers.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Those answers didn't look right. Please try again." };

  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in to save your score." };

  const admin = createAdminClient();
  const date = await latestFeedDate();
  if (!admin || !date) return { ok: false, error: "There's no quiz available right now." };

  const { data: rows } = await admin
    .from("quiz_questions")
    .select("id, position, answer_index, explanation, stories!inner(id, importance, created_at, feed_date)")
    .eq("stories.feed_date", date);
  type Row = { id: string; position: number; answer_index: number; explanation: string; stories: { id: string; importance: number; created_at: string } };
  // Grade the same questions the quiz page shows. If a new story landed while the reader was playing,
  // grade the set they were actually shown, as long as every answer belongs to today's quiz.
  const all = ((rows ?? []) as unknown as Row[]).map((r) => ({ ...r, story: r.stories }));
  const picked = pickDailyQuiz(all);
  const ids = Object.keys(parsed.data);
  const answeredSet = all.filter((r) => r.position === 0 && ids.includes(r.id));
  const questions = ids.length === picked.length && answeredSet.length === ids.length ? answeredSet : picked;
  if (!questions.length) return { ok: false, error: "There's no quiz available right now." };

  const answers = parsed.data;
  const results: QuestionResult[] = questions.map((q) => {
    const chosen = answers[q.id] ?? -1;
    return { id: q.id, chosen, answer_index: q.answer_index, correct: chosen === q.answer_index, explanation: q.explanation };
  });
  const score = results.filter((r) => r.correct).length;

  const { error: insertErr } = await admin
    .from("quiz_attempts")
    .insert({ user_id: user.id, feed_date: date, score, total: results.length, answers });
  if (insertErr) {
    if (insertErr.code === "23505") return { ok: false, error: "You already took this quiz. Check back tomorrow for a new one." };
    return { ok: false, error: "Couldn't save your score. Please try again." };
  }

  // Streaks count calendar days you play, so a reader who catches up on yesterday's quiz in the morning still keeps theirs.
  const { data: p } = await admin.from("profiles").select("current_streak, longest_streak, last_quiz_date").eq("id", user.id).single();
  const next = nextStreak({ current: p?.current_streak ?? 0, longest: p?.longest_streak ?? 0, last: p?.last_quiz_date ?? null }, feedDate());
  await admin.from("profiles").update({ current_streak: next.current, longest_streak: next.longest, last_quiz_date: next.last }).eq("id", user.id);

  revalidatePath("/", "layout");
  return { ok: true, score, total: results.length, streak: next.current, results };
}

/** Grade the weekly recap (Plus only). It's practice: nothing is saved and the streak is untouched. */
export async function submitWeekly(raw: Record<string, number>): Promise<QuizResult> {
  const parsed = Answers.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Those answers didn't look right. Please try again." };
  const viewer = await getViewer();
  if (!viewer.plus) return { ok: false, error: "The weekly recap is part of Decoded Plus." };

  const admin = createAdminClient();
  const latest = await latestFeedDate();
  if (!admin || !latest) return { ok: false, error: "There's no recap available right now." };

  const ids = Object.keys(parsed.data);
  const { data: questions } = await admin
    .from("quiz_questions")
    .select("id, answer_index, explanation, stories!inner(feed_date)")
    .in("id", ids)
    .gte("stories.feed_date", addDays(latest, -6));
  if (!questions?.length) return { ok: false, error: "There's no recap available right now." };

  const results: QuestionResult[] = questions.map((q) => {
    const chosen = parsed.data[q.id] ?? -1;
    return { id: q.id, chosen, answer_index: q.answer_index, correct: chosen === q.answer_index, explanation: q.explanation };
  });
  return { ok: true, score: results.filter((r) => r.correct).length, total: results.length, streak: null, results };
}
