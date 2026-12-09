import { z } from "zod";
import { CATEGORIES } from "./schemas";

export const AGE_RANGES = ["16-18", "19-24", "25-34", "35-49", "50-64", "65+"] as const;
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
    question: "You put $1,000 in a savings account that pays 5% a year, and leave it for two years. About how much is there?",
    options: ["$1,050", "$1,100", "$1,102.50", "$1,500"],
    answer: 2,
  },
  {
    id: "inflation",
    question: "Prices rise 4% this year and your pay rises 2%. What happens to what your money can buy?",
    options: ["It buys more", "It buys the same", "It buys less", "There's no way to tell"],
    answer: 2,
  },
  {
    id: "bonds",
    question: "When interest rates rise, what usually happens to the price of bonds people already own?",
    options: ["It rises", "It falls", "It stays exactly the same", "Bonds don't have prices"],
    answer: 1,
  },
  {
    id: "index",
    question: "Which is usually less risky for a beginner: one company's stock, or an index fund holding 500 companies?",
    options: ["The single stock", "The index fund", "They carry the same risk", "Neither has any risk"],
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
