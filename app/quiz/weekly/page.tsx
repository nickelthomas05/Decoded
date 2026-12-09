import { redirect } from "next/navigation";
import { PlusPrompt } from "@/components/PlusPrompt";
import { addDays, prettyDate } from "@/lib/dates";
import { getViewer, latestFeedDate } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { checkWeekly, submitWeekly } from "../actions";
import { QuizClient, type QuizQuestion } from "../QuizClient";

export const metadata = { title: "Weekly recap · Decoded" };

const MAX_QUESTIONS = 10;

export default async function WeeklyQuiz() {
  const viewer = await getViewer();
  if (viewer.authEnabled && !viewer.user) redirect("/login?next=/quiz/weekly");

  const header = (
    <>
      <p className="label">Weekly recap</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Your week in money</h1>
    </>
  );

  if (!viewer.plus) {
    return (
      <div className="mx-auto max-w-2xl">
        {header}
        <PlusPrompt
          className="mt-6"
          title="Lock in what you learned this week"
          body="The weekly recap pulls 10 questions from the past seven days of briefings. It's a quick way to check what stuck. Part of Decoded Plus."
          signedIn={!!viewer.user}
        />
      </div>
    );
  }

  const latest = await latestFeedDate();
  const since = latest ? addDays(latest, -6) : null;
  const db = await createClient();
  type Row = { id: string; question: string; options: string[]; stories: { id: string; headline_plain: string; importance: number; feed_date: string } };
  const { data } = since
    ? await db
        .from("quiz_questions")
        .select("id, question, options, stories!inner(id, headline_plain, importance, feed_date)")
        .eq("position", 0)
        .gte("stories.feed_date", since)
    : { data: [] };
  // The most important story of each day first, then the rest by importance.
  const questions: QuizQuestion[] = ((data ?? []) as unknown as Row[])
    .sort((a, b) => b.stories.importance - a.stories.importance || b.stories.feed_date.localeCompare(a.stories.feed_date))
    .slice(0, MAX_QUESTIONS)
    .map((r) => ({ id: r.id, question: r.question, options: r.options, story: { id: r.stories.id, headline: r.stories.headline_plain } }));

  return (
    <div className="mx-auto max-w-2xl">
      {header}
      {questions.length ? (
        <>
          <p className="mt-2 text-ink-2">
            {questions.length} questions from the briefings since {prettyDate(since!)}. Practice as often as you like.
          </p>
          <QuizClient questions={questions} past={null} streak={null} check={checkWeekly} submit={submitWeekly} />
        </>
      ) : (
        <p className="card mt-6 p-6 text-ink-2">No stories this week yet. The recap fills up as briefings are published.</p>
      )}
    </div>
  );
}
