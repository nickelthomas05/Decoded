"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LEVEL_COOKIE } from "@/lib/data";
import { OnboardingSchema, scoreKnowledge, type Knowledge } from "@/lib/onboarding";
import { createClient } from "@/lib/supabase/server";

export type OnboardingResult = { ok: true; level: Knowledge; correct: number } | { ok: false; error: string };

/** Grade the knowledge questions on the server and save the reader's answers to their profile. */
export async function saveOnboarding(input: unknown): Promise<OnboardingResult> {
  const parsed = OnboardingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Something in your answers didn't look right. Please try again." };
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const { level, correct } = scoreKnowledge(parsed.data.answers);
  const { error } = await db
    .from("profiles")
    .update({ age_range: parsed.data.age, knowledge_level: level, topics: parsed.data.topics, onboarded_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) return { ok: false, error: "Couldn't save your answers. Please try again." };

  // Beginners start on the Simple version. Everyone can still switch on any story.
  if (level === "beginner") {
    (await cookies()).set(LEVEL_COOKIE, "simple", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    await db.from("profiles").update({ reading_level: "simple" }).eq("id", user.id);
  }
  revalidatePath("/", "layout");
  return { ok: true, level, correct };
}
