/**
 * npm run marketaux:check
 * Confirms MARKETAUX_API_TOKEN in .env.local works, using 1 of the free plan's 25 daily requests.
 * Never prints the token.
 */
import { env } from "../lib/env";
import { MARKETAUX_DOMAINS, fromMarketaux } from "../lib/news";

async function main() {
  const token = env.marketauxToken?.trim();
  if (!token) {
    console.log("No token yet. Add a line like this to .env.local, then run this again:\n  MARKETAUX_API_TOKEN=your-token-here");
    process.exit(1);
  }
  const params = new URLSearchParams({ language: "en", domains: Object.keys(MARKETAUX_DOMAINS).join(","), limit: "3", api_token: token });
  const res = await fetch(`https://api.marketaux.com/v1/news/all?${params}`, { signal: AbortSignal.timeout(15_000) });
  const body = (await res.json().catch(() => ({}))) as { data?: unknown[]; error?: { code?: string; message?: string } };
  if (!res.ok) {
    const why = body.error?.code ?? `HTTP ${res.status}`;
    const hint =
      res.status === 401 ? "The token wasn't accepted. Copy it again from your Marketaux dashboard, with no spaces or quotes."
      : res.status === 402 || res.status === 429 ? "You've used today's free requests. They reset at midnight UTC (6 pm Central)."
      : "Marketaux had a problem. Try again in a few minutes.";
    console.log(`Marketaux said no (${why}). ${hint}`);
    process.exit(1);
  }
  const items = (body.data ?? []).map((a) => fromMarketaux(a as Parameters<typeof fromMarketaux>[0]));
  console.log(`Marketaux works. Sample headlines:`);
  for (const n of items) console.log(`  - ${n.headline} (${n.source})`);
  console.log("\nThe briefing will now pull Marketaux stories automatically on each run.");
}

main();
