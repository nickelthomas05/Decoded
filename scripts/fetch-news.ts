// Step 1 of each briefing run: fetch fresh free-source news and write the candidates file.
// Runs several times a day; each run adds up to PER_RUN_MAX_STORIES until the day holds DAILY_MAX_STORIES.
// Usage: npm run briefing:fetch
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { feedDate } from "../lib/dates";
import { slotsFor } from "../lib/feed";
import { fetchMarketauxNews, fetchMarketNews, filterNews } from "../lib/news";
import { countForDate, knownUrls, scriptAdminClient } from "../lib/store";

async function main() {
  const date = feedDate();
  // Finnhub is the main source; Marketaux (optional) fills gaps, especially on quiet weekends.
  const [finnhub, marketaux] = await Promise.all([fetchMarketNews(), fetchMarketauxNews()]);
  const fresh = filterNews([...finnhub, ...marketaux]).sort((a, b) => b.datetime - a.datetime);

  const db = scriptAdminClient();
  let known = new Set<string>();
  let already = 0;
  if (db) {
    known = await knownUrls(db, fresh.map((n) => n.url));
    already = await countForDate(db, date);
  } else {
    console.warn("Supabase is not configured: skipping the already-published check.");
  }

  const candidates = fresh.filter((n) => !known.has(n.url)).slice(0, 60);
  const slots = slotsFor(already);

  const dir = path.join("briefings", date);
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "candidates.json");
  writeFileSync(file, JSON.stringify({ date, slots, candidates }, null, 2));

  console.log(JSON.stringify({ date, file, candidates: candidates.length, fromMarketaux: marketaux.length, alreadyPublishedToday: already, slots }));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
