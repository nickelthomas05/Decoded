"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LEVEL_COOKIE, type Level } from "@/lib/data";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

/** Mark a term as known (stories stop highlighting it) or bring the highlight back. Signed-in readers only. */
export async function setTermKnown(slug: string, known: boolean): Promise<boolean> {
  if (!supabaseConfigured() || !/^[a-z0-9-]{1,80}$/.test(slug)) return false;
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return false;
  const { error } = known
    ? await db.from("learned_terms").upsert({ user_id: user.id, term_slug: slug, source: "manual" }, { onConflict: "user_id,term_slug", ignoreDuplicates: true })
    : await db.from("learned_terms").delete().eq("user_id", user.id).eq("term_slug", slug);
  return !error;
}

/** Remember the reader's preferred reading level (cookie for everyone, profile for signed-in readers). */
export async function setLevel(level: Level) {
  const value: Level = level === "detailed" ? "detailed" : "simple";
  (await cookies()).set(LEVEL_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  if (supabaseConfigured()) {
    const db = await createClient();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (user) await db.from("profiles").update({ reading_level: value }).eq("id", user.id);
  }
  revalidatePath("/story/[id]", "page");
}

/** Turn the daily briefing email on or off for the signed-in reader. */
export async function setEmailBriefing(on: boolean): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return false;
  const { error } = await db.from("profiles").update({ email_briefing: on }).eq("id", user.id);
  revalidatePath("/me");
  return !error;
}
