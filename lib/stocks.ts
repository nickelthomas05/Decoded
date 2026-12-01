import "server-only";
import { env } from "./env";
import { cleanSearchResults, type SearchHit } from "./stockText";

const BASE = "https://finnhub.io/api/v1";

export type Quote = { price: number; change: number; changePct: number; high: number; low: number; open: number; prevClose: number; at: number };
export type Profile = {
  name: string;
  ticker: string;
  exchange: string;
  industry: string | null;
  ipo: string | null;
  marketCapMillions: number | null;
  logo: string | null;
  website: string | null;
};

/**
 * Finnhub's free tier allows about 60 calls a minute, so every response is cached by Next.js:
 * searches for an hour, profiles for a day and quotes for a minute.
 */
async function finnhub<T>(path: string, revalidate: number): Promise<T | null> {
  const key = env.finnhubKey;
  if (!key) return null;
  try {
    const sep = path.includes("?") ? "&" : "?";
    const res = await fetch(`${BASE}${path}${sep}token=${key}`, { next: { revalidate }, signal: AbortSignal.timeout(6_000) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function searchStocks(q: string): Promise<SearchHit[]> {
  const data = await finnhub<{ result?: { symbol?: string; description?: string; type?: string }[] }>(
    `/search?q=${encodeURIComponent(q)}&exchange=US`,
    3600,
  );
  return cleanSearchResults(data?.result ?? []);
}

export async function getQuote(symbol: string): Promise<Quote | null> {
  const q = await finnhub<{ c: number; d: number | null; dp: number | null; h: number; l: number; o: number; pc: number; t: number }>(
    `/quote?symbol=${encodeURIComponent(symbol)}`,
    60,
  );
  if (!q || !q.c) return null;
  return { price: q.c, change: q.d ?? 0, changePct: q.dp ?? 0, high: q.h, low: q.l, open: q.o, prevClose: q.pc, at: q.t };
}

export async function getProfile(symbol: string): Promise<Profile | null> {
  const p = await finnhub<{
    name?: string;
    ticker?: string;
    exchange?: string;
    finnhubIndustry?: string;
    ipo?: string;
    marketCapitalization?: number;
    logo?: string;
    weburl?: string;
  }>(`/stock/profile2?symbol=${encodeURIComponent(symbol)}`, 86_400);
  if (!p?.name) return null;
  return {
    name: p.name,
    ticker: p.ticker || symbol,
    exchange: p.exchange ?? "",
    industry: p.finnhubIndustry || null,
    ipo: p.ipo || null,
    marketCapMillions: p.marketCapitalization || null,
    logo: p.logo?.startsWith("https://") ? p.logo : null,
    website: p.weburl?.startsWith("http") ? p.weburl : null,
  };
}
