import { describe, expect, it } from "vitest";
import { chunk, narrationSections, speakable } from "@/lib/narration";

describe("speakable", () => {
  it("reads US as U.S., not the word us", () => {
    expect(speakable("The US government and US stocks")).toBe("The U.S. government and U.S. stocks");
    expect(speakable("Tell us more")).toBe("Tell us more");
  });
  it("says money and percentages the way a person would", () => {
    expect(speakable("a $1.16 trillion surplus")).toBe("a 1.16 trillion dollars surplus");
    expect(speakable("a $25.9B offer")).toBe("a 25.9 billion dollars offer");
    expect(speakable("up 3.2% in Q3")).toBe("up 3.2 percent in the third quarter");
  });
  it("turns dashes into pauses", () => expect(speakable("Rates — for now — held")).toBe("Rates, for now, held"));
});

describe("narration", () => {
  it("reads headline, summary, story, then why it matters", () => {
    const parts = narrationSections({ headline_plain: "Head.", tldr: "Short.", simple: "Body.", why_it_matters: ["One.", "Two."] });
    expect(parts).toEqual(["Head.", "Short.", "Body.", "Why it matters. One. Two."]);
  });
  it("chunks long text by sentence without splitting sentences", () => {
    const text = Array.from({ length: 20 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const chunks = chunk(text, 100);
    expect(chunks.every((c) => c.length <= 100)).toBe(true);
    expect(chunks.join(" ")).toBe(text);
  });
});
