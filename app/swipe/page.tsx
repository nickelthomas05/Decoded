import { feedDate, prettyDate } from "@/lib/dates";
import { getBriefing, getViewer, latestFeedDate, termOfTheDay } from "@/lib/data";
import { pickDailyQuiz } from "@/lib/feed";
import { buildDeck } from "@/lib/swipe";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { checkAnswer } from "../quiz/actions";
import { lockedAnswers } from "../quiz/locked";
import { SwipeFeed, type SwipeQuestion } from "./SwipeFeed";

// Hidden for now: not linked from the menu. Add { href: "/swipe", label: "Swipe" } back to NAV in components/Header.tsx to bring it back.
export const metadata = { title: "Swipe · Decoded", description: "Today's financial news, one card at a time.", robots: { index: false } };

export default async function SwipePage() {
  const date = await latestFeedDate();
  const [stories, viewer, term] = await Promise.all([date ? getBriefing(date) : Promise.resolve([]), getViewer(), termOfTheDay()]);

  // Quiz cards use today's daily-quiz questions, so answers here count toward the quiz and the streak.
  let questions: SwipeQuestion[] = [];
  if (date && supabaseConfigured()) {
    const db = await createClient();
    type Row = { id: string; position: number; question: string; options: string[]; stories: { id: string; importance: number; created_at: string } };
    const { data } = await db
      .from("quiz_questions")
      .select("id, position, question, options, stories!inner(id, importance, created_at, feed_date)")
      .eq("stories.feed_date", date);
    questions = pickDailyQuiz(((data ?? []) as unknown as Row[]).map((r) => ({ ...r, story: r.stories }))).map((r) => ({
      id: r.id,
      storyId: r.stories.id,
      question: r.question,
      options: r.options,
    }));
  }
  const locked = viewer.user && date ? await lockedAnswers(date, questions.map((q) => q.id)) : {};
  const deck = buildDeck(stories, questions, term);

  return (
    <SwipeFeed
      deck={deck}
      dateLabel={prettyDate(date ?? feedDate())}
      signedIn={!!viewer.user}
      locked={locked}
      check={checkAnswer}
    />
  );
}
