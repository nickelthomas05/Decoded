// Step 1 of each briefing run: fetch fresh free-source news and write the candidates file.
// Runs several times a day; each run adds up to PER_RUN_MAX_STORIES until the day holds DAILY_MAX_STORIES.
// Usage: npm run briefing:fetch
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { feedDate } from "../lib/dates";
import { slotsFor } from "../lib/feed";
import { fetchCompanyNews, fetchMarketNews, filterNews, resolveLinks } from "../lib/news";
import { countForDate, knownHeadlines, knownUrls, scriptAdminClient } from "../lib/store";

async function main() {
  const date = feedDate();
  // Two Finnhub feeds: general market news (mostly Reuters and CNBC), and news about household-name companies.
  const [general, companyRaw] = await Promise.all([fetchMarketNews(), fetchCompanyNews()]);
  const generalFresh = filterNews(general).sort((a, b) => b.datetime - a.datetime);
  const companyFresh = filterNews(companyRaw).sort((a, b) => b.datetime - a.datetime);

  const db = scriptAdminClient();
  let known = new Set<string>();
  let already = 0;
  let company = companyFresh;
  if (db) {
    // Company links are only resolved to the real article for stories we haven't covered (by headline), to go easy on Finnhub.
    const seenHeadlines = await knownHeadlines(db, companyFresh.map((n) => n.headline));
    company = companyFresh.filter((n) => !seenHeadlines.has(n.headline));
  } else {
    console.warn("Supabase is not configured: skipping the already-published check.");
  }
  // The same article often shows up under several companies.
  const byHeadline = new Map(company.map((n) => [n.headline, n]));
  company = await resolveLinks([...byHeadline.values()]);

  const fresh = filterNews([...generalFresh, ...company]).sort((a, b) => b.datetime - a.datetime);
  if (db) {
    known = await knownUrls(db, fresh.map((n) => n.url));
    already = await countForDate(db, date);
  }

  const candidates = fresh.filter((n) => !known.has(n.url)).slice(0, 80);
  const slots = slotsFor(already);

  const dir = path.join("briefings", date);
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "candidates.json");
  writeFileSync(file, JSON.stringify({ date, slots, candidates }, null, 2));

  console.log(JSON.stringify({ date, file, candidates: candidates.length, fromCompanies: company.length, alreadyPublishedToday: already, slots }));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
