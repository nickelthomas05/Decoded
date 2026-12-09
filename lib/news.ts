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

// ── Marketaux (optional second source) ──

/** Free-to-read sites we ask Marketaux for, with the publisher name readers see. */
export const MARKETAUX_DOMAINS: Record<string, string> = {
  "finance.yahoo.com": "Yahoo Finance",
  "reuters.com": "Reuters",
  "cnbc.com": "CNBC",
  "marketwatch.com": "MarketWatch",
  "apnews.com": "AP News",
  "businessinsider.com": "Business Insider",
};

/**
 * Pages fetched per briefing run. The free plan allows 25 requests a day with 3 articles each;
 * 6 runs x 4 pages = 24 requests, so the daily limit is never hit.
 */
export const MARKETAUX_PAGES_PER_RUN = 4;

export type MarketauxArticle = {
  uuid: string;
  title: string;
  description: string | null;
  snippet: string | null;
  url: string;
  source: string;
  published_at: string;
};

/** Small stable number from a string, so Marketaux items get a numeric id like Finnhub's. */
const hashId = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Turn a Marketaux article into the same shape as a Finnhub item. */
export function fromMarketaux(a: MarketauxArticle): RawNews {
  const domain = a.source.toLowerCase().replace(/^www\./, "");
  return {
    id: hashId(a.uuid),
    headline: a.title?.trim() ?? "",
    summary: (a.description || a.snippet || "").trim(),
    source: MARKETAUX_DOMAINS[domain] ?? a.source,
    url: a.url,
    datetime: Math.floor(Date.parse(a.published_at) / 1000),
  };
}

/** Recent English news from free sites on Marketaux. Returns [] when no token is set or the service fails. */
export async function fetchMarketauxNews(now: Date = new Date()): Promise<RawNews[]> {
  if (!env.marketauxToken) return [];
  const since = new Date(now.getTime() - 24 * 3600 * 1000).toISOString().slice(0, 16);
  const out: RawNews[] = [];
  for (let page = 1; page <= MARKETAUX_PAGES_PER_RUN; page++) {
    const params = new URLSearchParams({
      language: "en",
      domains: Object.keys(MARKETAUX_DOMAINS).join(","),
      published_after: since,
      page: String(page),
      api_token: env.marketauxToken,
    });
    try {
      const res = await fetch(`https://api.marketaux.com/v1/news/all?${params}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
      if (!res.ok) {
        console.warn(`Marketaux request failed: ${res.status}. Continuing with Finnhub only.`);
        break;
      }
      const body = (await res.json()) as { data?: MarketauxArticle[] };
      const items = Array.isArray(body.data) ? body.data : [];
      out.push(...items.map(fromMarketaux));
      if (items.length === 0) break;
    } catch (e) {
      console.warn(`Marketaux unavailable (${e instanceof Error ? e.message : e}). Continuing with Finnhub only.`);
      break;
    }
  }
  return out;
}
