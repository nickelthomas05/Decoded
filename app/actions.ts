"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LEVEL_COOKIE, type Level } from "@/lib/data";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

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
