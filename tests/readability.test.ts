import { describe, expect, it } from "vitest";
import { numbersIn, readability, sentenceCount, syllables, unsupportedNumbers } from "../lib/readability";

describe("syllables", () => {
  it("estimates common words", () => {
    expect(syllables("cat")).toBe(1);
    expect(syllables("money")).toBe(2);
    expect(syllables("inflation")).toBe(3);
    expect(syllables("make")).toBe(1);
  });
});

describe("sentenceCount", () => {
  it("does not split on decimals or U.S.", () => {
    expect(sentenceCount("The U.S. added 7.74 million jobs. Prices rose.")).toBe(2);
  });
});

describe("readability", () => {
  it("scores plain writing lower than dense writing", () => {
    const plain = readability("Prices went up. People paid more for food. Pay did not keep up.");
    const dense = readability(
      "Persistent inflationary pressures, compounded by deteriorating supply-chain conditions, necessitated additional monetary tightening by policymakers.",
    );
    expect(plain.grade).toBeLessThan(dense.grade);
    expect(plain.ease).toBeGreaterThan(dense.ease);
  });
});

describe("number fact-check", () => {
  it("normalizes formats", () => {
    expect(numbersIn("about 2,300 jobs, $2.2 billion, up 4%")).toEqual(["2300", "2.2", "4"]);
  });
  it("flags numbers the source never mentions", () => {
    expect(unsupportedNumbers("Oil rose 4% to $80", "Oil jumps more than 4%")).toEqual(["80"]);
    expect(unsupportedNumbers("About 2,300 jobs", "affecting 2300 workers")).toEqual([]);
  });
});
