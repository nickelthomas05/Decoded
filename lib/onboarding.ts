import { z } from "zod";
import { CATEGORIES } from "./schemas";

export const AGE_RANGES = ["13-15", "16-18", "19-21", "22-24", "25+"] as const;
export type AgeRange = (typeof AGE_RANGES)[number];

export type Knowledge = "beginner" | "intermediate" | "advanced";

export const KNOWLEDGE_LABEL: Record<Knowledge, { name: string; blurb: string }> = {
  beginner: { name: "Starting out", blurb: "We'll lead with the Simple version and point out key terms as you go." },
  intermediate: { name: "Getting the hang of it", blurb: "You know the basics. We'll add context on why each story matters." },
  advanced: { name: "Money-savvy", blurb: "You know your stuff. Detailed stories will suit you best." },
};

/** Four quick questions, easiest first. The correct answer index lives here, on the server. */
export const KNOWLEDGE_QUESTIONS = [
  {
    id: "interest",
    question: "You put $100 in a savings account that pays 5% a year. About how much is there after one year?",
    options: ["$95", "$100", "$105", "$150"],
    answer: 2,
  },
  {
    id: "inflation",
    question: "Prices rise 4% this year and your pay rises 2%. What happens to what your money can buy?",
    options: ["It buys more", "It buys the same", "It buys less", "There's no way to tell"],
    answer: 2,
  },
  {
    id: "stock",
    question: "What does owning one share of a company's stock mean?",
    options: ["You lent the company money", "You own a small piece of the company", "You work for the company", "The company owes you a fixed payment"],
    answer: 1,
  },
  {
    id: "rates",
    question: "When the Federal Reserve raises interest rates, what usually happens to new car loans?",
    options: ["They get cheaper", "They get more expensive", "They stay the same", "They stop being offered"],
    answer: 1,
  },
] as const;

export const OnboardingSchema = z.object({
  age: z.enum(AGE_RANGES),
  answers: z.array(z.number().int().min(-1).max(3)).length(KNOWLEDGE_QUESTIONS.length),
  topics: z.array(z.enum(CATEGORIES)).max(CATEGORIES.length),
});
export type OnboardingInput = z.infer<typeof OnboardingSchema>;

export function scoreKnowledge(answers: readonly number[]): { correct: number; level: Knowledge } {
  const correct = KNOWLEDGE_QUESTIONS.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  const level: Knowledge = correct <= 1 ? "beginner" : correct <= 3 ? "intermediate" : "advanced";
  return { correct, level };
}

/** Stories in the reader's chosen topics, biggest first; empty if they chose none. */
export function pickForYou<T extends { category: string; importance: number }>(stories: T[], topics: readonly string[], max = 3): T[] {
  if (!topics.length) return [];
  return stories.filter((s) => topics.includes(s.category)).sort((a, b) => b.importance - a.importance).slice(0, max);
}
