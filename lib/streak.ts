import { addDays } from "./dates";

export type StreakState = { current: number; longest: number; last: string | null };

/** Streak after finishing a quiz on `today` (YYYY-MM-DD). Same-day repeats don't count twice. */
export function nextStreak(prev: StreakState, today: string): StreakState {
  if (prev.last === today) return prev;
  const current = prev.last === addDays(today, -1) ? prev.current + 1 : 1;
  return { current, longest: Math.max(prev.longest, current), last: today };
}

/** The streak to show right now: it's broken once a full day passes without a quiz. */
export function liveStreak(prev: StreakState, today: string): number {
  if (!prev.last) return 0;
  return prev.last === today || prev.last === addDays(today, -1) ? prev.current : 0;
}
