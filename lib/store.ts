// Saving decoded stories to Supabase. Used by scripts/publish.ts, so no Next.js-only imports here.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { RawNews } from "./news";
import type { Decoded } from "./schemas";
import { slugify } from "./terms";

/** Service-role client for scripts. Reads the same env names as the app. */
export function scriptAdminClient(): SupabaseClient | null {
  const url = process.env.FNT_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.FNT_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Source URLs already saved, so the same story is never decoded twice. */
export async function knownUrls(db: SupabaseClient, urls: string[]): Promise<Set<string>> {
  const known = new Set<string>();
  // Article URLs are long, so check in small batches to keep each request URL well under server limits.
  for (let i = 0; i < urls.length; i += 15) {
    const { data, error } = await db.from("stories").select("source_url").in("source_url", urls.slice(i, i + 15));
    if (error) throw new Error(`look up saved stories: ${error.message}`);
    for (const r of data ?? []) known.add(r.source_url as string);
  }
  return known;
}

/** Original headlines already saved, for feeds whose links change before saving (company news). */
export async function knownHeadlines(db: SupabaseClient, headlines: string[]): Promise<Set<string>> {
  const known = new Set<string>();
  for (let i = 0; i < headlines.length; i += 15) {
    const { data, error } = await db.from("stories").select("original_headline").in("original_headline", headlines.slice(i, i + 15));
    if (error) throw new Error(`look up saved headlines: ${error.message}`);
    for (const r of data ?? []) known.add(r.original_headline as string);
  }
  return known;
}

export async function countForDate(db: SupabaseClient, date: string): Promise<number> {
  const { count, error } = await db.from("stories").select("id", { count: "exact", head: true }).eq("feed_date", date);
  if (error) throw new Error(`count stories: ${error.message}`);
  return count ?? 0;
}

/** Upsert one decoded story with its glossary terms and quiz questions. Safe to re-run. */
export async function saveStory(db: SupabaseClient, date: string, item: RawNews, importance: number, d: Decoded): Promise<string> {
  const { data: story, error } = await db
    .from("stories")
    .upsert(
      {
        feed_date: date,
        source: item.source,
        source_url: item.url,
        original_headline: item.headline,
        published_at: new Date(item.datetime * 1000).toISOString(),
        category: d.category,
        importance,
        headline_plain: d.headline_plain,
        tldr: d.tldr,
        simple: d.simple,
        detailed: d.detailed,
        why_it_matters: d.why_it_matters,
      },
      { onConflict: "source_url" },
    )
    .select("id")
    .single();
  if (error || !story) throw new Error(`save story: ${error?.message}`);

  const bySlug = new Map(d.terms.map((t) => [slugify(t.term), { slug: slugify(t.term), term: t.term, definition: t.definition }]));
  bySlug.delete("");
  const terms = [...bySlug.values()];
  if (terms.length) {
    // Keep the first definition a term ever got so the glossary stays stable.
    const { error: tErr } = await db.from("terms").upsert(terms, { onConflict: "slug", ignoreDuplicates: true });
    if (tErr) throw new Error(`save terms: ${tErr.message}`);
    const links = terms.map((t) => ({ story_id: story.id, term_slug: t.slug }));
    const { error: lErr } = await db.from("story_terms").upsert(links, { onConflict: "story_id,term_slug", ignoreDuplicates: true });
    if (lErr) throw new Error(`link terms: ${lErr.message}`);
  }

  const quiz = d.quiz.map((q, i) => ({ story_id: story.id, position: i, ...q }));
  const { error: qErr } = await db.from("quiz_questions").upsert(quiz, { onConflict: "story_id,position" });
  if (qErr) throw new Error(`save quiz: ${qErr.message}`);
  return story.id as string;
}
