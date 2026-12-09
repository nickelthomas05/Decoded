import Link from "next/link";
import { redirect } from "next/navigation";
import { prettyDate } from "@/lib/dates";
import { getViewer, latestFeedDate } from "@/lib/data";
import { pickDailyQuiz } from "@/lib/feed";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { lockedAnswers } from "./locked";
import { QuizClient, type QuizQuestion } from "./QuizClient";
import { checkAnswer, submitQuiz, type QuestionResult } from "./actions";

export const metadata = { title: "Daily quiz · Decoded" };

export default async function QuizPage() {
  const viewer = await getViewer();
  if (!viewer.authEnabled) return <Empty text="The quiz needs Supabase to be set up first (see README)." />;
  if (!viewer.user) redirect("/login?next=/quiz");

  const date = await latestFeedDate();
  if (!date) return <Empty text="There's no quiz yet. The first one arrives with the first briefing." />;

  const db = await createClient();
  type Row = {
    id: string;
    position: number;
    question: string;
    options: string[];
    stories: { id: string; headline_plain: string; importance: number; created_at: string };
  };
  const { data: rows } = await db
    .from("quiz_questions")
    .select("id, position, question, options, stories!inner(id, headline_plain, importance, created_at, feed_date)")
    .eq("stories.feed_date", date);
  const all = ((rows ?? []) as unknown as Row[]).map((r) => ({ ...r, story: r.stories }));
  const toQuestion = (r: Row): QuizQuestion => ({ id: r.id, question: r.question, options: r.options, story: { id: r.stories.id, headline: r.stories.headline_plain } });

  // Already played? Show the questions they actually answered, even if the briefing grew afterwards.
  const { data: attempt } = await db.from("quiz_attempts").select("score, total, answers").eq("feed_date", date).maybeSingle();
  const answered = attempt ? Object.keys(attempt.answers as Record<string, number>) : [];
  const shown = attempt ? all.filter((r) => answered.includes(r.id)) : pickDailyQuiz(all);
  const questions = shown.map(toQuestion);
  if (!questions.length) return <Empty text="There's no quiz for this briefing yet." />;

  let past: { score: number; total: number; results: QuestionResult[] } | null = null;
  if (attempt) {
    const admin = createAdminClient();
    const { data: keys } = admin ? await admin.from("quiz_questions").select("id, answer_index, explanation").in("id", questions.map((q) => q.id)) : { data: [] };
    const byId = new Map((keys ?? []).map((k) => [k.id as string, k]));
    const answers = attempt.answers as Record<string, number>;
    past = {
      score: attempt.score,
      total: attempt.total,
      results: questions.map((q) => {
        const k = byId.get(q.id);
        const chosen = answers[q.id] ?? -1;
        return { id: q.id, chosen, answer_index: k?.answer_index ?? -1, correct: chosen === k?.answer_index, explanation: k?.explanation ?? "" };
      }),
    };
  }

  // Answers already locked in today (from the swipe feed or before a reload) pick up where the reader left off.
  const locked = attempt ? {} : await lockedAnswers(date, questions.map((q) => q.id));

  return (
    <div className="mx-auto max-w-2xl">
      <p className="label">Daily quiz · {prettyDate(date)}</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">How well did you follow today?</h1>
      <p className="mt-2 text-ink-2">
        {questions.length} quick questions on today&apos;s briefing. One question from each of the day&apos;s biggest stories. You&apos;ll see right away if you got each one. Answers lock in once you tap, and every day you play grows your streak.
      </p>
      <QuizClient questions={questions} past={past} streak={viewer.streak} locked={locked} check={checkAnswer} submit={submitQuiz} />
      <Link href="/quiz/weekly" className="mt-6 block rounded-xl border border-dashed border-line p-4 text-sm text-ink-2 hover:border-signal">
        <strong className="text-ink">Weekly recap quiz:</strong> 10 questions from the past week&apos;s biggest stories.{" "}
        {viewer.plus ? "Take it now →" : "Part of Decoded Plus →"}
      </Link>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="card mx-auto max-w-xl p-8 text-center">
      <p className="text-ink-2">{text}</p>
      <Link href="/" className="btn btn-ghost mt-4">
        Back to the briefing
      </Link>
    </div>
  );
}
