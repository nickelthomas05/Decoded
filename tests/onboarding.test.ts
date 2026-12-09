import { describe, expect, it } from "vitest";
import { KNOWLEDGE_QUESTIONS, OnboardingSchema, pickForYou, scoreKnowledge } from "../lib/onboarding";

const right = KNOWLEDGE_QUESTIONS.map((q) => q.answer as number);

describe("scoreKnowledge", () => {
  it("all right is advanced", () => expect(scoreKnowledge(right)).toEqual({ correct: 4, level: "advanced" }));
  it("two or three right is intermediate", () => {
    expect(scoreKnowledge([right[0], right[1], -1, -1]).level).toBe("intermediate");
    expect(scoreKnowledge([right[0], right[1], right[2], -1]).level).toBe("intermediate");
  });
  it("skipped or wrong answers count as beginner", () => expect(scoreKnowledge([-1, -1, -1, right[3]]).level).toBe("beginner"));
});

describe("OnboardingSchema", () => {
  it("accepts a full answer", () => expect(OnboardingSchema.safeParse({ age: "16-18", answers: right, topics: ["Crypto"] }).success).toBe(true));
  it("rejects unknown topics and ages", () => {
    expect(OnboardingSchema.safeParse({ age: "13-15", answers: right, topics: [] }).success).toBe(false);
    expect(OnboardingSchema.safeParse({ age: "16-18", answers: right, topics: ["Sports"] }).success).toBe(false);
  });
});

describe("pickForYou", () => {
  const stories = [
    { id: 1, category: "Tech", importance: 3 },
    { id: 2, category: "Crypto", importance: 5 },
    { id: 3, category: "Markets", importance: 4 },
    { id: 4, category: "Tech", importance: 4 },
  ];
  it("keeps chosen topics, biggest first", () => expect(pickForYou(stories, ["Tech", "Crypto"]).map((s) => s.id)).toEqual([2, 4, 1]));
  it("returns nothing with no topics", () => expect(pickForYou(stories, [])).toEqual([]));
});
