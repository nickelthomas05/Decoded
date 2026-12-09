/**
 * Knowledge levels: a reader's level grows as they learn words and answer quiz questions right.
 * Names are plain and work for any age.
 */

export const LEVELS = [
  { level: 1, name: "Newcomer", points: 0 },
  { level: 2, name: "Learner", points: 50 },
  { level: 3, name: "Informed", points: 150 },
  { level: 4, name: "Fluent", points: 350 },
  { level: 5, name: "Savvy", points: 700 },
  { level: 6, name: "Expert", points: 1200 },
] as const;

export const POINTS = { word: 10, correct: 5 } as const;

/** Head start from the setup quiz, so people who already know their stuff don't begin at the bottom. */
export const START_BONUS: Record<string, number> = { beginner: 0, intermediate: 50, advanced: 150 };

export type ProgressInput = { wordsLearned: number; correctAnswers: number; knowledge: string | null };

export type Progress = {
  points: number;
  level: number;
  name: string;
  next: { level: number; name: string; points: number } | null;
  /** 0 to 1 progress toward the next level (1 at the top level). */
  toNext: number;
  wordsLearned: number;
  correctAnswers: number;
};

export function pointsFor({ wordsLearned, correctAnswers, knowledge }: ProgressInput): number {
  return wordsLearned * POINTS.word + correctAnswers * POINTS.correct + (START_BONUS[knowledge ?? ""] ?? 0);
}

export function progressFor(input: ProgressInput): Progress {
  const points = pointsFor(input);
  const i = LEVELS.findLastIndex((l) => points >= l.points);
  const cur = LEVELS[i];
  const next = LEVELS[i + 1] ?? null;
  return {
    points,
    level: cur.level,
    name: cur.name,
    next: next ? { level: next.level, name: next.name, points: next.points } : null,
    toNext: next ? (points - cur.points) / (next.points - cur.points) : 1,
    wordsLearned: input.wordsLearned,
    correctAnswers: input.correctAnswers,
  };
}
