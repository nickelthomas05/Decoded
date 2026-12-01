import { describe, expect, it } from "vitest";
import { DecodedSchema } from "@/lib/schemas";
import { marketWeather } from "@/lib/weather";

const sample = {
  headline_plain: "The Federal Reserve kept interest rates the same.",
  tldr: "Borrowing costs stay where they are for now.",
  category: "Economy",
  simple: "Para one.\n\nPara two.",
  detailed: "Longer version.",
  why_it_matters: ["Car loans and credit cards cost about the same as last month."],
  terms: [{ term: "interest rates", definition: "The price of borrowing money." }],
  quiz: [{ question: "What did the Fed do?", options: ["Raised rates", "Cut rates", "Kept rates the same", "Closed banks"], answer_index: 2, explanation: "It held rates steady." }],
};

describe("DecodedSchema", () => {
  it("accepts a well-formed decoded story", () => {
    expect(DecodedSchema.parse(sample).category).toBe("Economy");
  });
  it("rejects unknown categories and bad quiz shapes", () => {
    expect(DecodedSchema.safeParse({ ...sample, category: "Gossip" }).success).toBe(false);
    expect(DecodedSchema.safeParse({ ...sample, quiz: [{ ...sample.quiz[0], options: ["a", "b"] }] }).success).toBe(false);
    expect(DecodedSchema.safeParse({ ...sample, quiz: [{ ...sample.quiz[0], answer_index: 4 }] }).success).toBe(false);
  });
});

describe("marketWeather", () => {
  it("maps daily moves to plain-English moods", () => {
    expect(marketWeather(1.4).kind).toBe("sunny");
    expect(marketWeather(0.5).kind).toBe("partly");
    expect(marketWeather(0.1).kind).toBe("cloudy");
    expect(marketWeather(-0.1).kind).toBe("cloudy");
    expect(marketWeather(-0.6).kind).toBe("rain");
    expect(marketWeather(-2).kind).toBe("storm");
  });
});
