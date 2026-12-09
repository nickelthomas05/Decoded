import { describe, expect, it } from "vitest";
import { buildDeck } from "@/lib/swipe";

const story = (id: string, importance = 3) => ({ id, category: "Markets", importance });
const stories = Array.from({ length: 10 }, (_, i) => story(`s${i}`, i === 1 ? 5 : 3));
const questions = stories.map((s) => ({ id: `q-${s.id}`, storyId: s.id }));

describe("buildDeck", () => {
  const deck = buildDeck(stories, questions, { term: "yield" });
  const kinds = deck.map((c) => c.kind);

  it("starts with an intro and ends with the end card", () => {
    expect(kinds[0]).toBe("intro");
    expect(kinds.at(-1)).toBe("end");
  });
  it("shows every story once, in order", () => {
    expect(deck.flatMap((c) => (c.kind === "story" ? [c.story.id] : []))).toEqual(stories.map((s) => s.id));
  });
  it("adds a quiz after every 3 stories, about the biggest one just read", () => {
    const quizzes = deck.flatMap((c) => (c.kind === "quiz" ? [c.question.storyId] : []));
    expect(quizzes).toHaveLength(3);
    expect(quizzes[0]).toBe("s1");
    expect(kinds.indexOf("quiz")).toBe(kinds.indexOf("story") + 3);
  });
  it("adds one word card and one money card", () => {
    expect(kinds.filter((k) => k === "word")).toHaveLength(1);
    expect(kinds.filter((k) => k === "money")).toHaveLength(1);
  });
  it("skips quiz and word cards when there's nothing to show", () => {
    const short = buildDeck(stories.slice(0, 4), [], null).map((c) => c.kind);
    expect(short).toEqual(["intro", "story", "story", "story", "story", "end"]);
  });
});
