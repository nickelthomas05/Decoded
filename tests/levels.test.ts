import { describe, expect, it } from "vitest";
import { LEVELS, pointsFor, progressFor } from "@/lib/levels";

const p = (wordsLearned: number, correctAnswers: number, quizDays: number) => progressFor({ wordsLearned, correctAnswers, quizDays });

describe("levels", () => {
  it("everyone starts as a Newcomer", () => {
    expect(p(0, 0, 0)).toMatchObject({ points: 0, level: 1, name: "Newcomer", pointsToGo: 100, daysToGo: 3 });
  });
  it("right answers are worth 10 and quiz-learned words 5", () => expect(pointsFor({ wordsLearned: 4, correctAnswers: 3 })).toBe(50));
  it("can't be rushed: enough points in one day isn't enough", () => {
    const oneBigDay = p(20, 8, 1); // 180 points, 1 quiz day
    expect(oneBigDay.name).toBe("Newcomer");
    expect(oneBigDay.daysToGo).toBe(2);
  });
  it("can't be farmed: showing up without getting answers right isn't enough", () => {
    expect(p(0, 2, 10).name).toBe("Newcomer");
  });
  it("needs both points and days", () => {
    expect(p(0, 10, 3).name).toBe("Learner");
    expect(p(0, 30, 7).name).toBe("Informed");
  });
  it("progress follows whichever requirement is further behind", () => {
    expect(p(0, 10, 2).toNext).toBeCloseTo(2 / 3); // points done, 2 of 3 days
    expect(p(0, 5, 3).toNext).toBeCloseTo(0.5); // days done, 50 of 100 points
  });
  it("Expert takes about two months of steady quizzes", () => {
    expect(LEVELS.at(-1)!.days).toBeGreaterThanOrEqual(60);
    expect(p(0, 300, 60).name).toBe("Expert");
    expect(p(0, 300, 59).name).toBe("Savvy");
    expect(p(0, 300, 60).next).toBeNull();
  });
});
