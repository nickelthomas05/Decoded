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
export const FREE_SOURCES = ["yahoo", "reuters", "cnbc", "marketwatch", "associated press", "ap news", "business insider", "motley fool", "thestreet", "investopedia"];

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

// ── Company news: brands readers actually know ──

/** Household-name companies whose news tends to matter to everyday readers. One Finnhub request each per run. */
export const WATCHED_COMPANIES = [
  "AAPL", "NVDA", "MSFT", "AMZN", "GOOGL", "META", "TSLA", "NFLX",
  "DIS", "WMT", "COST", "TGT", "NKE", "SBUX", "MCD", "RBLX",
];

/** Free-to-read publishers that company-news links can land on, with the name readers see. Anything else is dropped. */
export const READABLE_HOSTS: Record<string, string> = {
  "finance.yahoo.com": "Yahoo Finance",
  "www.yahoo.com": "Yahoo Finance",
  "www.cnbc.com": "CNBC",
  "www.reuters.com": "Reuters",
  "apnews.com": "AP News",
  "www.fool.com": "The Motley Fool",
  "www.thestreet.com": "TheStreet",
  "www.investopedia.com": "Investopedia",
  "www.businessinsider.com": "Business Insider",
  "www.marketwatch.com": "MarketWatch",
};

/** Stock-tip and listicle headlines: not news, and not what Decoded is for. */
const CLICKBAIT = [
  /^prediction:/i,
  /\b\d+ (top |best |great )?(stocks?|reasons|things|growth stocks|dividend stocks)\b/i,
  /\bstocks? to (buy|watch|own|hold)\b/i,
  /\b(should you|is it time to|time to) (buy|sell)\b/i,
  /\bis .{1,40} a (buy|sell|bargain)\b/i,
  /\b(buy|sell) (it|this stock|now)\b/i,
  /\bcould .{1,30} stock\b/i,
  /\bp\/e\b|price target|analyst (rating|upgrade|downgrade)s?\b/i,
  /\b(top|best) \d+\b/i,
  /\b(undervalued|overvalued|unstoppable|millionaire|no-brainer)\b/i,
  /\bcase for buying\b/i,
];
export const isClickbait = (headline: string) => CLICKBAIT.some((r) => r.test(headline));

/** Last day's news for the watched companies, minus clickbait. Links still point at Finnhub's redirect; see resolveLinks. */
export async function fetchCompanyNews(now: Date = new Date()): Promise<RawNews[]> {
  if (!env.finnhubKey) return [];
  const to = now.toISOString().slice(0, 10);
  const from = new Date(now.getTime() - 24 * 3600 * 1000).toISOString().slice(0, 10);
  const out: RawNews[] = [];
  for (const symbol of WATCHED_COMPANIES) {
    try {
      const res = await fetch(`https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${from}&to=${to}&token=${env.finnhubKey}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as RawNews[];
      if (Array.isArray(data)) out.push(...data.filter((n) => n.headline && !isClickbait(n.headline)));
    } catch {
      // One company failing shouldn't stop the run.
    }
  }
  return out;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Company-news links go through a Finnhub redirect. Follow each one (gently: Finnhub rate-limits bursts) to the real
 * article, keep it only if it lands on a free-to-read publisher, and label it with that publisher's name.
 */
export async function resolveLinks(items: RawNews[], max = 25): Promise<RawNews[]> {
  const out: RawNews[] = [];
  for (const n of items.slice(0, max)) {
    try {
      const host = new URL(n.url).host;
      if (host !== "finnhub.io") {
        out.push(n);
        continue;
      }
      const res = await fetch(n.url, { redirect: "manual", signal: AbortSignal.timeout(8_000) });
      const loc = res.headers.get("location");
      const target = loc ? new URL(loc, n.url) : null;
      const name = target ? READABLE_HOSTS[target.host] : undefined;
      if (target && name) out.push({ ...n, url: target.toString(), source: name });
    } catch {
      // Skip links we can't follow.
    }
    await sleep(300);
  }
  return out;
}
