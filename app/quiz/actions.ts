"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addDays, feedDate } from "@/lib/dates";
import { getViewer, latestFeedDate } from "@/lib/data";
import { pickDailyQuiz } from "@/lib/feed";
import { nextStreak } from "@/lib/streak";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { termsTestedBy, type Term } from "@/lib/terms";

export type QuestionResult = { id: string; chosen: number; answer_index: number; correct: boolean; explanation: string };
export type QuizResult =
  | { ok: true; score: number; total: number; streak: number | null; results: QuestionResult[]; learned?: string[] }
  | { ok: false; error: string };

const Answers = z.record(z.string().uuid(), z.number().int().min(0).max(3));

/** Columns needed to grade a question and find the terms it tests. */
const GRADE_COLUMNS = "id, position, question, options, answer_index, explanation";
const STORY_TERMS = "story_terms(terms(slug, term, definition))";

type Gradable = { id: string; question: string; options: string[]; answer_index: number; terms: Term[] };

const termsOf = (story: { story_terms?: { terms: Term | null }[] } | null) => (story?.story_terms ?? []).flatMap((st) => (st.terms ? [st.terms] : []));

/**
 * Save the terms behind every question the reader got right, so stories stop highlighting them.
 * Returns the names of terms that are new for this reader.
 */
async function recordLearned(userId: string, questions: Gradable[], results: QuestionResult[]): Promise<string[]> {
  const admin = createAdminClient();
  if (!admin) return [];
  const right = new Set(results.filter((r) => r.correct).map((r) => r.id));
  const found = new Map<string, Term>();
  for (const q of questions) {
    if (!right.has(q.id)) continue;
    for (const t of termsTestedBy(q.question, q.options[q.answer_index] ?? "", q.terms)) found.set(t.slug, t);
  }
  if (!found.size) return [];
  const { data: before } = await admin.from("learned_terms").select("term_slug").eq("user_id", userId).in("term_slug", [...found.keys()]);
  const known = new Set((before ?? []).map((r) => r.term_slug as string));
  const fresh = [...found.values()].filter((t) => !known.has(t.slug));
  if (fresh.length) {
    await admin.from("learned_terms").upsert(
      fresh.map((t) => ({ user_id: userId, term_slug: t.slug, source: "quiz" })),
      { onConflict: "user_id,term_slug", ignoreDuplicates: true },
    );
  }
  return fresh.map((t) => t.term);
}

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
    .select(`${GRADE_COLUMNS}, stories!inner(id, importance, created_at, feed_date, ${STORY_TERMS})`)
    .eq("stories.feed_date", date);
  type Row = {
    id: string;
    position: number;
    question: string;
    options: string[];
    answer_index: number;
    explanation: string;
    stories: { id: string; importance: number; created_at: string; story_terms?: { terms: Term | null }[] };
  };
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

  const learned = await recordLearned(user.id, questions.map((q) => ({ ...q, terms: termsOf(q.stories) })), results);

  revalidatePath("/", "layout");
  return { ok: true, score, total: results.length, streak: next.current, results, learned };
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
    .select(`${GRADE_COLUMNS}, stories!inner(feed_date, ${STORY_TERMS})`)
    .in("id", ids)
    .gte("stories.feed_date", addDays(latest, -6));
  if (!questions?.length) return { ok: false, error: "There's no recap available right now." };

  const results: QuestionResult[] = questions.map((q) => {
    const chosen = parsed.data[q.id] ?? -1;
    return { id: q.id, chosen, answer_index: q.answer_index, correct: chosen === q.answer_index, explanation: q.explanation };
  });
  type Row = Gradable & { explanation: string; stories: { story_terms?: { terms: Term | null }[] } };
  const rows = questions as unknown as Row[];
  const learned = viewer.user ? await recordLearned(viewer.user.id, rows.map((q) => ({ ...q, terms: termsOf(q.stories) })), results) : [];
  return { ok: true, score: results.filter((r) => r.correct).length, total: results.length, streak: null, results, learned };
}
