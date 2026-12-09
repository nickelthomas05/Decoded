import { describe, expect, it } from "vitest";
import { LEVELS, pointsFor, progressFor } from "@/lib/levels";

describe("levels", () => {
  it("everyone starts as a Newcomer", () => {
    const p = progressFor({ wordsLearned: 0, correctAnswers: 0, knowledge: null });
    expect(p).toMatchObject({ points: 0, level: 1, name: "Newcomer", toNext: 0 });
    expect(p.next?.name).toBe("Learner");
  });
  it("words are worth 10 and right answers 5", () => expect(pointsFor({ wordsLearned: 3, correctAnswers: 4, knowledge: null })).toBe(50));
  it("the setup quiz gives a head start", () => {
    expect(progressFor({ wordsLearned: 0, correctAnswers: 0, knowledge: "advanced" }).name).toBe("Informed");
    expect(progressFor({ wordsLearned: 0, correctAnswers: 0, knowledge: "intermediate" }).name).toBe("Learner");
  });
  it("tracks progress toward the next level", () => {
    const p = progressFor({ wordsLearned: 10, correctAnswers: 0, knowledge: null }); // 100 points: halfway from 50 to 150
    expect(p.name).toBe("Learner");
    expect(p.toNext).toBeCloseTo(0.5);
  });
  it("tops out at Expert", () => {
    const p = progressFor({ wordsLearned: 200, correctAnswers: 0, knowledge: null });
    expect(p.level).toBe(LEVELS.at(-1)!.level);
    expect(p.next).toBeNull();
    expect(p.toNext).toBe(1);
  });
});
