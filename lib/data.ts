import "server-only";
import { cookies } from "next/headers";
import { addDays, feedDate } from "./dates";
import { DAILY_MAX_STORIES } from "./feed";
import { FREE_ARCHIVE_DAYS, FREE_GLOSSARY_LIMIT } from "./plans";
import { progressFor, type Progress } from "./levels";
import { liveStreak } from "./streak";
import { createAdminClient, createClient, supabaseConfigured } from "./supabase/server";
import type { Term } from "./terms";

export type Story = {
  id: string;
  feed_date: string;
  source: string;
  source_url: string;
  original_headline: string;
  published_at: string;
  category: string;
  importance: number;
  headline_plain: string;
  tldr: string;
  simple: string;
  why_it_matters: string[];
  created_at: string;
  audio_url?: string | null;
  audio_seconds?: number | null;
};

/** Every column browsers may read. `detailed` is a Plus perk, fetched separately through story_detailed(). */
const STORY_COLUMNS =
  "id, feed_date, source, source_url, original_headline, published_at, category, importance, headline_plain, tldr, simple, why_it_matters, created_at, audio_url, audio_seconds";

export type Level = "simple" | "detailed";
export const LEVEL_COOKIE = "level";

export async function getLevel(): Promise<Level> {
  return (await cookies()).get(LEVEL_COOKIE)?.value === "detailed" ? "detailed" : "simple";
}

/** The newest feed date that has stories (today after the morning run, otherwise the last one). */
export async function latestFeedDate(): Promise<string | null> {
  if (!supabaseConfigured()) return null;
  const db = await createClient();
  const { data } = await db.from("stories").select("feed_date").order("feed_date", { ascending: false }).limit(1).maybeSingle();
  return (data?.feed_date as string) ?? null;
}

/** One day's briefing. Row-level security returns nothing for archive dates unless the reader has Plus. */
export async function getBriefing(date: string): Promise<Story[]> {
  const db = await createClient();
  const { data } = await db
    .from("stories")
    .select(STORY_COLUMNS)
    .eq("feed_date", date)
    .order("importance", { ascending: false })
    .order("published_at", { ascending: false });
  return (data as unknown as Story[]) ?? [];
}

export type StoryResult =
  | { kind: "open"; story: Story; terms: Term[] }
  | { kind: "locked"; teaser: Pick<Story, "id" | "headline_plain" | "tldr" | "feed_date" | "category"> }
  | null;

export async function getStory(id: string): Promise<StoryResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createClient();
  const { data: story } = await db.from("stories").select(STORY_COLUMNS).eq("id", id).maybeSingle();
  if (!story) {
    // Hidden by row-level security? Then it's an archive story: show a teaser and an upgrade prompt.
    const admin = createAdminClient();
    const { data: teaser } = admin
      ? await admin.from("stories").select("id, headline_plain, tldr, feed_date, category").eq("id", id).maybeSingle()
      : { data: null };
    return teaser ? { kind: "locked", teaser: teaser as Extract<StoryResult, { kind: "locked" }>["teaser"] } : null;
  }
  const { data: links } = await db.from("story_terms").select("terms(slug, term, definition)").eq("story_id", id);
  const terms = (links ?? []).flatMap((l) => (l.terms ? [l.terms as unknown as Term] : []));
  return { kind: "open", story: story as unknown as Story, terms };
}

/** The Detailed version of a story. The database only returns it to Plus members. */
export async function getDetailed(id: string): Promise<string | null> {
  const db = await createClient();
  const { data } = await db.rpc("story_detailed", { story_id: id });
  return (data as string | null) ?? null;
}

export type ArchiveDay = { date: string; count: number; headlines: string[]; open: boolean };

/** Past briefings, newest first. Free readers can open the last FREE_ARCHIVE_DAYS feed days; older ones show as locked previews. */
export async function getArchive(plus: boolean, days = 30): Promise<ArchiveDay[]> {
  if (!supabaseConfigured()) return [];
  const db = plus ? await createClient() : createAdminClient();
  if (!db) return [];
  // Filter by date rather than a row limit: a busy day can hold up to DAILY_MAX_STORIES stories.
  const { data } = await db
    .from("stories")
    .select("feed_date, headline_plain, importance")
    .gte("feed_date", addDays(feedDate(), -days))
    .order("feed_date", { ascending: false })
    .order("importance", { ascending: false })
    .limit(days * DAILY_MAX_STORIES);
  const byDate = new Map<string, string[]>();
  for (const r of (data ?? []) as { feed_date: string; headline_plain: string }[]) {
    byDate.set(r.feed_date, [...(byDate.get(r.feed_date) ?? []), r.headline_plain]);
  }
  const entries = [...byDate.entries()].slice(0, days);
  const freeFrom = entries.length ? addDays(entries[0][0], -(FREE_ARCHIVE_DAYS - 1)) : "";
  return entries.map(([date, headlines]) => ({ date, count: headlines.length, headlines, open: plus || date >= freeFrom }));
}

/** Glossary terms, A to Z. Free readers get the newest FREE_GLOSSARY_LIMIT; Plus gets all of them. */
export async function getGlossary(plus: boolean): Promise<{ terms: Term[]; total: number }> {
  if (!supabaseConfigured()) return { terms: [], total: 0 };
  const db = await createClient();
  let query = db.from("terms").select("slug, term, definition", { count: "exact" }).order("created_at", { ascending: false });
  if (!plus) query = query.limit(FREE_GLOSSARY_LIMIT);
  const { data, count } = await query;
  const terms = ((data as Term[]) ?? []).sort((a, b) => a.term.localeCompare(b.term));
  return { terms, total: count ?? terms.length };
}

/** A stable "term of the day" picked from the glossary by date. */
export async function termOfTheDay(): Promise<Term | null> {
  const { terms } = await getGlossary(false);
  if (!terms.length) return null;
  const seed = [...feedDate()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return terms[seed % terms.length];
}

export type Viewer = {
  authEnabled: boolean;
  user: { id: string; email: string | null } | null;
  profile: {
    display_name: string | null;
    reading_level: Level;
    current_streak: number;
    longest_streak: number;
    last_quiz_date: string | null;
    age_range: string | null;
    knowledge_level: "beginner" | "intermediate" | "advanced" | null;
    topics: string[];
    onboarded_at: string | null;
    email_briefing: boolean;
  } | null;
  streak: number;
  plus: boolean;
  /** Plus given free (no Stripe subscription). Null when not complimentary. */
  complimentary: { expires_at: string | null } | null;
  subscription: { status: string; current_period_end: string | null; cancel_at_period_end: boolean } | null;
};

const ACTIVE = ["active", "trialing", "past_due"];

export async function getViewer(): Promise<Viewer> {
  const anon: Viewer = { authEnabled: supabaseConfigured(), user: null, profile: null, streak: 0, plus: false, complimentary: null, subscription: null };
  if (!anon.authEnabled) return anon;
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return anon;
  const [{ data: profile }, { data: subs }, { data: comp }] = await Promise.all([
    db.from("profiles").select("display_name, reading_level, current_streak, longest_streak, last_quiz_date, age_range, knowledge_level, topics, onboarded_at, email_briefing").eq("id", user.id).maybeSingle(),
    db.from("subscriptions").select("status, current_period_end, cancel_at_period_end").in("status", ACTIVE).limit(1),
    db.from("complimentary_plus").select("expires_at").maybeSingle(),
  ]);
  const streak = profile ? liveStreak({ current: profile.current_streak, longest: profile.longest_streak, last: profile.last_quiz_date }, feedDate()) : 0;
  const subscription = (subs?.[0] as Viewer["subscription"]) ?? null;
  const complimentary = comp && (!comp.expires_at || new Date(comp.expires_at as string) > new Date()) ? { expires_at: (comp.expires_at as string | null) ?? null } : null;
  return {
    authEnabled: true,
    user: { id: user.id, email: user.email ?? null },
    profile: (profile as Viewer["profile"]) ?? null,
    streak,
    plus: Boolean(subscription || complimentary),
    complimentary,
    subscription,
  };
}

/** Decoded stories that mention a company by name, newest first. Row-level security limits free readers to the last 7 days. */
export async function storiesMentioning(names: string[], limit = 5): Promise<Story[]> {
  const terms = names.map((n) => n.replace(/[^A-Za-z0-9&' -]/g, " ").trim()).filter((n) => n.length >= 3);
  if (!supabaseConfigured() || !terms.length) return [];
  const db = await createClient();
  const filters = terms.flatMap((t) => ["headline_plain", "original_headline", "tldr"].map((col) => `${col}.ilike."*${t}*"`));
  const { data } = await db
    .from("stories")
    .select(STORY_COLUMNS)
    .or(filters.join(","))
    .order("feed_date", { ascending: false })
    .order("importance", { ascending: false })
    .limit(limit);
  return (data as unknown as Story[]) ?? [];
}

/** Slugs of the terms the signed-in reader already knows (empty when signed out). */
export async function getLearnedSlugs(slugs?: string[]): Promise<string[]> {
  if (!supabaseConfigured()) return [];
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return [];
  let query = db.from("learned_terms").select("term_slug").eq("user_id", user.id);
  if (slugs) {
    if (!slugs.length) return [];
    query = query.in("term_slug", slugs);
  }
  const { data } = await query;
  return (data ?? []).map((r) => r.term_slug as string);
}

/**
 * The signed-in reader's knowledge level. Only effort counts: words learned by getting a quiz question right
 * (not "I know this one"), right daily-quiz answers (including ones locked in for a quiz that isn't finished yet),
 * and days with a finished daily quiz. Weekly recap practice doesn't count.
 */
export async function getProgress(): Promise<Progress | null> {
  if (!supabaseConfigured()) return null;
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const [{ count: words }, { data: attempts }, { data: responses }] = await Promise.all([
    db.from("learned_terms").select("term_slug", { count: "exact", head: true }).eq("user_id", user.id).eq("source", "quiz"),
    db.from("quiz_attempts").select("feed_date, score").eq("user_id", user.id),
    db.from("quiz_responses").select("feed_date").eq("user_id", user.id).eq("correct", true),
  ]);
  const finished = new Set((attempts ?? []).map((a) => a.feed_date as string));
  const correct =
    (attempts ?? []).reduce((n, a) => n + (a.score as number), 0) + (responses ?? []).filter((r) => !finished.has(r.feed_date as string)).length;
  return progressFor({ wordsLearned: words ?? 0, correctAnswers: correct, quizDays: finished.size });
}

/** Every term the signed-in reader has learned, newest first. */
export async function getLearnedTerms(): Promise<(Term & { learned_at: string })[]> {
  if (!supabaseConfigured()) return [];
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return [];
  const { data } = await db.from("learned_terms").select("learned_at, terms(slug, term, definition)").eq("user_id", user.id).order("learned_at", { ascending: false });
  return ((data ?? []) as unknown as { learned_at: string; terms: Term | null }[]).flatMap((r) => (r.terms ? [{ ...r.terms, learned_at: r.learned_at }] : []));
}
