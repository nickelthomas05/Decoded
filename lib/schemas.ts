import { z } from "zod";

export const CATEGORIES = ["Markets", "Economy", "Companies", "Tech", "Crypto", "Policy", "Personal Finance", "World"] as const;
export type Category = (typeof CATEGORIES)[number];


export const DecodedSchema = z.object({
  headline_plain: z.string().min(1),
  tldr: z.string().min(1),
  category: z.enum(CATEGORIES),
  simple: z.string().min(1),
  detailed: z.string().min(1),
  why_it_matters: z.array(z.string().min(1)).min(1).max(4),
  terms: z.array(z.object({ term: z.string().min(1), definition: z.string().min(1) })).max(8),
  quiz: z
    .array(
      z.object({
        question: z.string().min(1),
        options: z.array(z.string().min(1)).length(4),
        answer_index: z.number().int().min(0).max(3),
        explanation: z.string().min(1),
      }),
    )
    .min(1)
    .max(3),
});
export type Decoded = z.infer<typeof DecodedSchema>;

/** The file the daily Claude Code task writes: briefings/<date>/briefing.json */
export const BriefingSchema = z.object({
  stories: z
    .array(
      DecodedSchema.extend({
        url: z.string().url(),
        importance: z.number().int().min(1).max(5),
      }),
    )
    .min(1)
    .max(10),
});
export type Briefing = z.infer<typeof BriefingSchema>;
