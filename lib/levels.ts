/**
 * Knowledge levels. A level takes real effort: points only come from the daily quiz (one per day),
 * and every level also needs a number of days with a finished quiz, so it can't be rushed in one sitting.
 * Tapping "I know this one" on a word earns nothing.
 */

export const LEVELS = [
  { level: 1, name: "Newcomer", points: 0, days: 0 },
  { level: 2, name: "Learner", points: 100, days: 3 },
  { level: 3, name: "Informed", points: 300, days: 7 },
  { level: 4, name: "Fluent", points: 750, days: 15 },
  { level: 5, name: "Savvy", points: 1500, days: 30 },
  { level: 6, name: "Expert", points: 3000, days: 60 },
] as const;

/** A right daily-quiz answer, and a word learned by getting a quiz question about it right. */
export const POINTS = { correct: 10, word: 5 } as const;

export type ProgressInput = { wordsLearned: number; correctAnswers: number; quizDays: number };

export type Progress = ProgressInput & {
  points: number;
  level: number;
  name: string;
  next: { level: number; name: string; points: number; days: number } | null;
  /** What's still needed for the next level. */
  pointsToGo: number;
  daysToGo: number;
  /** 0 to 1 toward the next level, by whichever requirement is further behind (1 at the top). */
  toNext: number;
};

export function pointsFor({ wordsLearned, correctAnswers }: Pick<ProgressInput, "wordsLearned" | "correctAnswers">): number {
  return Math.max(0, wordsLearned) * POINTS.word + Math.max(0, correctAnswers) * POINTS.correct;
}

export function progressFor(input: ProgressInput): Progress {
  const points = pointsFor(input);
  const days = Math.max(0, input.quizDays);
  const i = LEVELS.findLastIndex((l) => points >= l.points && days >= l.days);
  const cur = LEVELS[i];
  const next = LEVELS[i + 1] ?? null;
  const frac = (have: number, from: number, to: number) => (to <= from ? 1 : Math.min(1, Math.max(0, (have - from) / (to - from))));
  return {
    ...input,
    points,
    level: cur.level,
    name: cur.name,
    next: next ? { level: next.level, name: next.name, points: next.points, days: next.days } : null,
    pointsToGo: next ? Math.max(0, next.points - points) : 0,
    daysToGo: next ? Math.max(0, next.days - days) : 0,
    toNext: next ? Math.min(frac(points, cur.points, next.points), frac(days, cur.days, next.days)) : 1,
  };
}
