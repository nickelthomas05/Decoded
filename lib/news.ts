import { env } from "./env";

export type RawNews = {
  id: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
  datetime: number; // unix seconds
};

/**
 * Free-to-read publishers. Bloomberg and other paywalled outlets are left out
 * on purpose: every story links back to its original, and readers must be able to open it.
 */
export const FREE_SOURCES = ["yahoo", "reuters", "cnbc", "marketwatch", "associated press", "ap news", "business insider"];

export const isFreeSource = (source: string) => {
  const s = source.toLowerCase().trim();
  return FREE_SOURCES.some((f) => s === f || s.startsWith(`${f} `) || s.includes(f));
};

/** Keep free-source items from the last `maxAgeHours`, with a usable headline, summary, and URL; drop duplicate URLs. */
export function filterNews(items: RawNews[], now: Date = new Date(), maxAgeHours = 24): RawNews[] {
  const cutoff = now.getTime() / 1000 - maxAgeHours * 3600;
  const seen = new Set<string>();
  return items.filter((n) => {
    if (!n.headline?.trim() || !n.url?.startsWith("https://") || n.datetime < cutoff) return false;
    if (!isFreeSource(n.source ?? "")) return false;
    if (seen.has(n.url)) return false;
    seen.add(n.url);
    return true;
  });
}

/** Finnhub general market news (free tier). Returns [] when no key is configured. */
export async function fetchMarketNews(): Promise<RawNews[]> {
  if (!env.finnhubKey) throw new Error("FINNHUB_API_KEY is not set");
  const res = await fetch(`https://finnhub.io/api/v1/news?category=general&token=${env.finnhubKey}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Finnhub news request failed: ${res.status}`);
  const data = (await res.json()) as RawNews[];
  return Array.isArray(data) ? data : [];
}
