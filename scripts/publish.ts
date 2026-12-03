// Step 3 of the daily briefing: validate briefing.json and save it to Supabase.
// Usage: npm run briefing:publish [-- --dry-run] [-- --date YYYY-MM-DD]
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { feedDate } from "../lib/dates";
import type { RawNews } from "../lib/news";
import { BriefingSchema } from "../lib/schemas";
import { saveStory, scriptAdminClient } from "../lib/store";
import { segmentText, slugify } from "../lib/terms";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const date = args.includes("--date") ? args[args.indexOf("--date") + 1] : feedDate();

async function main() {
  const dir = path.join("briefings", date);
  const { candidates } = JSON.parse(readFileSync(path.join(dir, "candidates.json"), "utf8")) as { candidates: RawNews[] };
  const parsed = BriefingSchema.safeParse(JSON.parse(readFileSync(path.join(dir, "briefing.json"), "utf8")));
  if (!parsed.success) {
    console.error("briefing.json is invalid:");
    for (const issue of parsed.error.issues) console.error(`  ${issue.path.join(".")}: ${issue.message}`);
    process.exit(1);
  }

  const byUrl = new Map(candidates.map((c) => [c.url, c]));
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const [i, s] of parsed.data.stories.entries()) {
    if (!byUrl.has(s.url)) problems.push(`stories.${i}.url is not one of today's candidates: ${s.url}`);
    if (seen.has(s.url)) problems.push(`stories.${i}.url is listed twice`);
    seen.add(s.url);
    const text = `${s.simple}\n${s.detailed}`;
    const terms = s.terms.map((t) => ({ slug: slugify(t.term), ...t }));
    const found = new Set(segmentText(text, terms).flatMap((seg) => (seg.term ? [seg.term.slug] : [])));
    for (const t of terms) if (!found.has(t.slug)) problems.push(`stories.${i}: term "${t.term}" does not appear word-for-word in simple or detailed`);
  }
  if (problems.length) {
    console.error("briefing.json has problems:");
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }

  if (dryRun) {
    console.log(JSON.stringify({ date, valid: true, stories: parsed.data.stories.length }));
    return;
  }

  const db = scriptAdminClient();
  if (!db) throw new Error("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)");
  let saved = 0;
  for (const s of parsed.data.stories) {
    const { url, importance, ...decoded } = s;
    const source = byUrl.get(url)!;
    await saveStory(db, date, source, importance, decoded);
    // Keep the source text next to what we wrote, so `npm run validate` can compare them later.
    // candidates.json and briefing.json are overwritten by each run; this log is not.
    appendFileSync(
      path.join(dir, "published.jsonl"),
      JSON.stringify({ url, source: source.source, headline: source.headline, summary: source.summary, importance, ...decoded }) + "\n",
    );
    saved++;
  }
  console.log(JSON.stringify({ date, saved }));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
