"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

const Creds = z.object({ email: z.email(), password: z.string().min(8, "Password must be at least 8 characters") });

const safeNext = (n: FormDataEntryValue | null) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/");

export type AuthResult = { ok: boolean; message: string } | null;

const fail = (message: string): AuthResult => ({ ok: false, message });

export async function authenticate(_: AuthResult, form: FormData): Promise<AuthResult> {
  const parsed = Creds.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const supabase = await createClient();
  const mode = form.get("mode");
  if (mode === "signup") {
    // Decoded is written for readers 16 and up, so accounts are 16+ (this also keeps us well clear of COPPA's under-13 rules).
    if (form.get("age16") !== "on") return fail("You must be 16 or older to create an account. You can still read every story without one.");
    const origin = process.env.VERCEL_ENV === "production" ? siteUrl() : ((await headers()).get("origin") ?? siteUrl());
    const { data, error } = await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: `${origin}/welcome` } });
    if (error) return fail(error.message);
    if (!data.session) {
      return {
        ok: true,
        message: `Almost done. We sent a confirmation link to ${parsed.data.email}. Click it (check spam too), then come back and sign in.`,
      };
    }
    // Brand-new readers take the one-minute setup quiz first.
    redirect("/welcome");
  } else {
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error?.code === "email_not_confirmed") return fail("Please confirm your email first. Click the link we sent you (check spam too).");
    if (error) return fail(error.code === "invalid_credentials" ? "That email and password don't match. New here? Create an account below." : error.message);
  }
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
