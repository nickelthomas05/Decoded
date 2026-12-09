"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addDays, feedDate } from "@/lib/dates";
import { getProgress, getViewer, latestFeedDate } from "@/lib/data";
import { progressFor, type Progress } from "@/lib/levels";
import { pickDailyQuiz } from "@/lib/feed";
import { nextStreak } from "@/lib/streak";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { termsTestedBy, type Term } from "@/lib/terms";

export type QuestionResult = { id: string; chosen: number; answer_index: number; correct: boolean; explanation: string };
export type QuizResult =
  | { ok: true; score: number; total: number; streak: number | null; results: QuestionResult[]; learned?: string[]; progress?: Progress; leveledUp?: boolean }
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
  // A word only earns points once it's proven in a quiz, so words marked "I know this one" get upgraded here.
  const { data: before } = await admin.from("learned_terms").select("term_slug, source").eq("user_id", userId).in("term_slug", [...found.keys()]);
  const proven = new Set((before ?? []).filter((r) => r.source === "quiz").map((r) => r.term_slug as string));
  const fresh = [...found.values()].filter((t) => !proven.has(t.slug));
  if (fresh.length) {
    await admin.from("learned_terms").upsert(
      fresh.map((t) => ({ user_id: userId, term_slug: t.slug, source: "quiz", learned_at: new Date().toISOString() })),
      { onConflict: "user_id,term_slug" },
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

  // Answers checked one at a time are locked in: they win over anything the browser sends now.
  const { data: locked } = await admin.from("quiz_responses").select("question_id, chosen").eq("user_id", user.id).eq("feed_date", date);
  const answers: Record<string, number> = { ...parsed.data, ...Object.fromEntries((locked ?? []).map((l) => [l.question_id as string, l.chosen as number])) };
  const unlocked = questions.filter((q) => !(locked ?? []).some((l) => l.question_id === q.id) && answers[q.id] !== undefined);
  if (unlocked.length) {
    await admin.from("quiz_responses").upsert(
      unlocked.map((q) => ({ user_id: user.id, question_id: q.id, feed_date: date, chosen: answers[q.id], correct: answers[q.id] === q.answer_index })),
      { onConflict: "user_id,question_id", ignoreDuplicates: true },
    );
  }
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

  // Level after this quiz, and whether today's quiz pushed it up: take away today's answers, words and quiz day.
  const progress = (await getProgress()) ?? undefined;
  let leveledUp = false;
  if (progress) {
    const { data: first } = await admin.from("quiz_responses").select("created_at").eq("user_id", user.id).eq("feed_date", date).order("created_at").limit(1).maybeSingle();
    const { count: wordsToday } = first
      ? await admin.from("learned_terms").select("term_slug", { count: "exact", head: true }).eq("user_id", user.id).eq("source", "quiz").gte("learned_at", first.created_at as string)
      : { count: learned.length };
    const before = progressFor({
      wordsLearned: progress.wordsLearned - (wordsToday ?? 0),
      correctAnswers: progress.correctAnswers - score,
      quizDays: progress.quizDays - 1,
    });
    leveledUp = progress.level > before.level;
  }

  revalidatePath("/", "layout");
  return { ok: true, score, total: results.length, streak: next.current, results, learned, progress, leveledUp };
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

export type CheckResult =
  | { ok: true; chosen: number; answer_index: number; correct: boolean; explanation: string; learned: string[] }
  | { ok: false; error: string; signIn?: boolean };

const Check = z.object({ id: z.string().uuid(), chosen: z.number().int().min(0).max(3) });

/**
 * Check one answer from today's quiz the moment it's tapped. The first answer is locked in,
 * so tapping again (or reloading) returns the same result instead of a second try.
 */
export async function checkAnswer(id: string, chosen: number): Promise<CheckResult> {
  const parsed = Check.safeParse({ id, chosen });
  if (!parsed.success) return { ok: false, error: "That answer didn't look right. Please try again." };

  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to answer and build your streak.", signIn: true };

  const admin = createAdminClient();
  const date = await latestFeedDate();
  if (!admin || !date) return { ok: false, error: "There's no quiz available right now." };

  const { data: q } = await admin
    .from("quiz_questions")
    .select(`${GRADE_COLUMNS}, stories!inner(feed_date, ${STORY_TERMS})`)
    .eq("id", parsed.data.id)
    .maybeSingle();
  type Row = Gradable & { position: number; explanation: string; stories: { feed_date: string; story_terms?: { terms: Term | null }[] } };
  const row = q as unknown as Row | null;
  if (!row || row.position !== 0 || row.stories.feed_date !== date) return { ok: false, error: "That question isn't part of today's quiz anymore. Reload to get the latest." };

  // Already finished today's quiz? Show the answer they gave then.
  const { data: attempt } = await admin.from("quiz_attempts").select("answers").eq("user_id", user.id).eq("feed_date", date).maybeSingle();
  const finished = (attempt?.answers as Record<string, number> | undefined)?.[row.id];

  const { data: existing } = await admin.from("quiz_responses").select("chosen").eq("user_id", user.id).eq("question_id", row.id).maybeSingle();
  let locked = (existing?.chosen as number | undefined) ?? finished;
  let learned: string[] = [];
  if (locked === undefined) {
    const correct = parsed.data.chosen === row.answer_index;
    await admin
      .from("quiz_responses")
      .upsert({ user_id: user.id, question_id: row.id, feed_date: date, chosen: parsed.data.chosen, correct }, { onConflict: "user_id,question_id", ignoreDuplicates: true });
    // Read it back in case two taps raced: whichever landed first is the locked answer.
    const { data: saved } = await admin.from("quiz_responses").select("chosen").eq("user_id", user.id).eq("question_id", row.id).single();
    locked = (saved?.chosen as number | undefined) ?? parsed.data.chosen;
    const result = { id: row.id, chosen: locked, answer_index: row.answer_index, correct: locked === row.answer_index, explanation: row.explanation };
    learned = await recordLearned(user.id, [{ ...row, terms: termsOf(row.stories) }], [result]);
  }
  return { ok: true, chosen: locked, answer_index: row.answer_index, correct: locked === row.answer_index, explanation: row.explanation, learned };
}

/** Instant check for the weekly recap (Plus). Practice only: nothing is locked and the streak is untouched. */
export async function checkWeekly(id: string, chosen: number): Promise<CheckResult> {
  const parsed = Check.safeParse({ id, chosen });
  if (!parsed.success) return { ok: false, error: "That answer didn't look right. Please try again." };
  const viewer = await getViewer();
  if (!viewer.user || !viewer.plus) return { ok: false, error: "The weekly recap is part of Decoded Plus." };
  const admin = createAdminClient();
  const latest = await latestFeedDate();
  if (!admin || !latest) return { ok: false, error: "There's no recap available right now." };
  const { data: q } = await admin
    .from("quiz_questions")
    .select(`${GRADE_COLUMNS}, stories!inner(feed_date, ${STORY_TERMS})`)
    .eq("id", parsed.data.id)
    .gte("stories.feed_date", addDays(latest, -6))
    .maybeSingle();
  type Row = Gradable & { explanation: string; stories: { story_terms?: { terms: Term | null }[] } };
  const row = q as unknown as Row | null;
  if (!row) return { ok: false, error: "That question isn't in this week's recap." };
  const correct = parsed.data.chosen === row.answer_index;
  const result = { id: row.id, chosen: parsed.data.chosen, answer_index: row.answer_index, correct, explanation: row.explanation };
  const learned = await recordLearned(viewer.user.id, [{ ...row, terms: termsOf(row.stories) }], [result]);
  return { ok: true, chosen: parsed.data.chosen, answer_index: row.answer_index, correct, explanation: row.explanation, learned };
}
