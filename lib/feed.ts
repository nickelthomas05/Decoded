// How the feed fills up over a day. Shared by the fetch script, the pages and the quiz.

/** Most stories one feed date can hold. The briefing grows through the day until it reaches this. */
export const DAILY_MAX_STORIES = 45;

/** Most stories one scheduled run may add, so each update stays focused on what's new. */
export const PER_RUN_MAX_STORIES = 10;

/** How many stories the daily quiz draws from (one question each). */
export const DAILY_QUIZ_SIZE = 8;

/** Open slots for the next run, given how many stories are already published today. */
export function slotsFor(alreadyPublished: number): number {
  return Math.max(0, Math.min(PER_RUN_MAX_STORIES, DAILY_MAX_STORIES - alreadyPublished));
}

export type QuizRow = {
  id: string;
  position: number;
  story: { id: string; importance: number; created_at: string };
};

/**
 * The daily quiz: the first question from each of the day's most important stories.
 * Ties go to the story published earliest, so the quiz a reader saw in the morning
 * only changes if a more important story arrives later in the day.
 */
export function pickDailyQuiz<T extends QuizRow>(rows: T[], size = DAILY_QUIZ_SIZE): T[] {
  const firstPerStory = new Map<string, T>();
  for (const r of rows) {
    const cur = firstPerStory.get(r.story.id);
    if (!cur || r.position < cur.position) firstPerStory.set(r.story.id, r);
  }
  return [...firstPerStory.values()]
    .sort(
      (a, b) =>
        b.story.importance - a.story.importance ||
        a.story.created_at.localeCompare(b.story.created_at) ||
        a.story.id.localeCompare(b.story.id),
    )
    .slice(0, size);
}
