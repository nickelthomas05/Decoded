/**
 * npm run email:send      Send today's briefing to everyone who turned the email on (once per person per day).
 * npm run email:preview   Write the email to email-preview.html without sending anything.
 * npm run email:test      Send one sample to EMAIL_TEST_TO (or the contact email). Doesn't touch subscribers.
 *
 * Runs on this PC after the briefing is published. Safe to run on every scheduled run:
 * it skips anyone who already got today's email, and does nothing until there are enough stories.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { prettyDate } from "../lib/dates";
import { pickEmailStories, renderBriefingEmail } from "../lib/email";
import { scriptAdminClient } from "../lib/store";

const PREVIEW = process.argv.includes("--preview");
const TEST = process.argv.includes("--test");
const MIN_STORIES = 3;
const SITE = (process.env.EMAIL_SITE_URL || "https://decoded-phi.vercel.app").replace(/\/$/, "");
const TEST_SENDER = "Decoded <onboarding@resend.dev>";
const FROM = process.env.EMAIL_FROM || TEST_SENDER;
const POSTAL = process.env.EMAIL_POSTAL_ADDRESS?.trim() || null;
const RESEND_KEY = process.env.RESEND_API_KEY?.trim();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const db = scriptAdminClient();
  if (!db) return console.log("Supabase isn't configured in .env.local. Skipping.");
  const { data: latest } = await db.from("stories").select("feed_date").order("feed_date", { ascending: false }).limit(1).maybeSingle();
  if (!latest) return console.log("No stories yet. Nothing to send.");
  const date = latest.feed_date as string;
  const { data: rows } = await db
    .from("stories")
    .select("id, category, importance, headline_plain, tldr, why_it_matters, source, published_at")
    .eq("feed_date", date);
  const stories = pickEmailStories((rows ?? []) as { id: string; category: string; importance: number; headline_plain: string; tldr: string; why_it_matters: string[]; source: string; published_at: string }[]);

  if (PREVIEW) {
    const { subject, html } = renderBriefingEmail({ stories, totalToday: rows?.length ?? stories.length, dateLabel: prettyDate(date), siteUrl: SITE, unsubscribeUrl: `${SITE}/api/email/unsubscribe?token=preview`, streak: 4, postalAddress: POSTAL });
    const out = path.resolve("email-preview.html");
    writeFileSync(out, html);
    return console.log(`Subject: ${subject}\nPreview written to ${out}`);
  }

  if (!RESEND_KEY) return console.log("Email not set up yet (no RESEND_API_KEY in .env.local). Skipping.");

  if (TEST) {
    const to = process.env.EMAIL_TEST_TO || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    if (!to) return console.log("Set EMAIL_TEST_TO in .env.local to choose where the test goes.");
    const email = renderBriefingEmail({ stories, totalToday: rows?.length ?? stories.length, dateLabel: prettyDate(date), siteUrl: SITE, unsubscribeUrl: `${SITE}/api/email/unsubscribe?token=test`, streak: 4, postalAddress: POSTAL });
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to, subject: `[Test] ${email.subject}`, html: email.html, text: email.text }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    return console.log(res.ok ? `Test email sent to ${to}. Check that inbox (and Spam).` : `Resend said no (${res.status}): ${body.message ?? "unknown error"}`);
  }
  if (stories.length < MIN_STORIES) return console.log(`Only ${stories.length} stories for ${date} so far. Waiting for more before emailing.`);
  if (FROM !== TEST_SENDER && !POSTAL) {
    return console.log("Set EMAIL_POSTAL_ADDRESS in .env.local before sending from your own domain (US anti-spam law requires it). Skipping.");
  }

  const { data: subs } = await db.from("profiles").select("id, email_token, current_streak").eq("email_briefing", true);
  const { data: done } = await db.from("email_sends").select("user_id").eq("feed_date", date);
  const already = new Set((done ?? []).map((d) => d.user_id as string));
  const todo = (subs ?? []).filter((s) => !already.has(s.id as string));
  if (!todo.length) return console.log(`Everyone subscribed already has the ${date} email.`);

  let sent = 0;
  for (const sub of todo) {
    // Claim this person's email for today first, so two runs at once can't double-send.
    const { error: claim } = await db.from("email_sends").insert({ user_id: sub.id, feed_date: date });
    if (claim) continue;
    const { data: u } = await db.auth.admin.getUserById(sub.id as string);
    const to = u?.user?.email;
    if (!to) continue;
    const unsubscribeUrl = `${SITE}/api/email/unsubscribe?token=${sub.email_token}`;
    const email = renderBriefingEmail({ stories, totalToday: rows?.length ?? stories.length, dateLabel: prettyDate(date), siteUrl: SITE, unsubscribeUrl, streak: (sub.current_streak as number) ?? 0, postalAddress: POSTAL });
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      }),
    });
    if (res.ok) sent++;
    else {
      // Release the claim so the next run tries again.
      await db.from("email_sends").delete().eq("user_id", sub.id).eq("feed_date", date);
      const why = (await res.json().catch(() => ({}))) as { message?: string };
      console.warn(`Couldn't email one reader (${res.status}${why.message ? `: ${why.message}` : ""}).`);
    }
    await sleep(600); // Resend's free plan allows 2 emails a second
  }
  console.log(`Sent the ${date} briefing to ${sent} of ${todo.length} readers.`);
}

main();
