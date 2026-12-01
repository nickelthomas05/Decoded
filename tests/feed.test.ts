import { describe, expect, it } from "vitest";
import { DAILY_MAX_STORIES, PER_RUN_MAX_STORIES, pickDailyQuiz, slotsFor } from "@/lib/feed";

describe("slotsFor", () => {
  it("caps each run and the whole day", () => {
    expect(slotsFor(0)).toBe(PER_RUN_MAX_STORIES);
    expect(slotsFor(DAILY_MAX_STORIES - 3)).toBe(3);
    expect(slotsFor(DAILY_MAX_STORIES)).toBe(0);
    expect(slotsFor(DAILY_MAX_STORIES + 5)).toBe(0);
  });
});

describe("pickDailyQuiz", () => {
  const row = (id: string, story: string, importance: number, created_at: string, position = 0) => ({
    id,
    position,
    story: { id: story, importance, created_at },
  });

  it("takes one question per story, most important first, earliest on ties", () => {
    const rows = [
      row("q1", "a", 3, "2026-12-01T13:00:00Z"),
      row("q2", "a", 3, "2026-12-01T13:00:00Z", 1),
      row("q3", "b", 5, "2026-12-01T16:00:00Z"),
      row("q4", "c", 3, "2026-12-01T10:00:00Z"),
    ];
    expect(pickDailyQuiz(rows).map((r) => r.id)).toEqual(["q3", "q4", "q1"]);
  });

  it("limits the quiz size", () => {
    const rows = Array.from({ length: 20 }, (_, i) => row(`q${i}`, `s${i}`, 3, `2026-12-01T${String(i).padStart(2, "0")}:00:00Z`));
    expect(pickDailyQuiz(rows, 8)).toHaveLength(8);
  });
});
