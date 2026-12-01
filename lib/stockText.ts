// Plain-English helpers for the stock pages. No server-only imports, so they are easy to test.

/** US tickers and ETFs: letters, digits, dots and dashes (e.g. BRK.B). */
export const SYMBOL_RE = /^[A-Z0-9][A-Z0-9.-]{0,9}$/;

export function normalizeSymbol(raw: string): string | null {
  const s = decodeURIComponent(raw).trim().toUpperCase();
  return SYMBOL_RE.test(s) ? s : null;
}

export type SearchHit = { symbol: string; name: string; type: string };

type RawHit = { symbol?: string; description?: string; type?: string };

/** Keep US-listed shares and ETFs, drop foreign listings and odd instruments. */
export function cleanSearchResults(raw: RawHit[], limit = 8): SearchHit[] {
  const seen = new Set<string>();
  const out: SearchHit[] = [];
  for (const r of raw) {
    const symbol = r.symbol?.toUpperCase() ?? "";
    if (!SYMBOL_RE.test(symbol) || symbol.includes(".") || seen.has(symbol)) continue;
    if (r.type !== "Common Stock" && r.type !== "ETP") continue;
    seen.add(symbol);
    out.push({ symbol, name: r.description?.trim() || symbol, type: r.type === "ETP" ? "Fund (ETF)" : "Company" });
    if (out.length >= limit) break;
  }
  return out;
}

export const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Finnhub reports market cap in millions of dollars. */
export function bigMoney(millions: number): string {
  const dollars = millions * 1_000_000;
  const units: [number, string][] = [
    [1e12, "trillion"],
    [1e9, "billion"],
    [1e6, "million"],
  ];
  for (const [size, word] of units) {
    if (dollars >= size) {
      const v = dollars / size;
      return `$${v >= 100 ? Math.round(v) : v.toFixed(v >= 10 ? 1 : 2)} ${word}`;
    }
  }
  return money(dollars);
}

/** "Apple Inc." -> "Apple", "Ford Motor Co" -> "Ford Motor". Used to find Decoded stories that mention the company. */
export function shortName(name: string): string {
  const cleaned = name
    .replace(/[^A-Za-z0-9&' .-]/g, " ")
    .replace(/\b(incorporated|inc|corporation|corp|company|co|holdings?|group|ltd|limited|plc|class [a-z]|sa|nv|ag)\b\.?/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[ .,-]+$/, "");
  return cleaned;
}

/** One plain sentence about today's move. */
export function moveSentence(name: string, price: number, change: number, changePct: number, prevClose: number): string {
  const first = `One share of ${name} costs about ${money(price)}.`;
  if (!prevClose) return first;
  if (Math.abs(change) < 0.005) return `${first} That's the same as the last closing price.`;
  const dir = change > 0 ? "up" : "down";
  return `${first} That's ${dir} ${money(Math.abs(change))}, or ${Math.abs(changePct).toFixed(2)}%, from the last closing price of ${money(prevClose)}.`;
}

const GENERIC_FIRST_WORDS = new Set(["general", "american", "united", "first", "national", "international", "global", "bank", "new", "the", "royal", "western", "eastern", "southern", "northern"]);

/** Names to look for in Decoded stories: "Ford Motor" -> ["Ford Motor", "Ford"]. Skips first words too generic to search on. */
export function mentionNames(name: string): string[] {
  const short = shortName(name);
  const names = short.length >= 3 ? [short] : [];
  const first = short.split(" ")[0];
  if (first && first !== short && first.length >= 4 && !GENERIC_FIRST_WORDS.has(first.toLowerCase())) names.push(first);
  return names;
}

/** "NASDAQ NMS - GLOBAL MARKET" -> "Nasdaq", "NEW YORK STOCK EXCHANGE, INC." -> "New York Stock Exchange". */
export function exchangeName(raw: string): string {
  const u = raw.toUpperCase();
  if (u.startsWith("NASDAQ")) return "Nasdaq";
  if (u.includes("NEW YORK STOCK EXCHANGE")) return "New York Stock Exchange";
  if (u.includes("NYSE ARCA")) return "NYSE Arca";
  if (u.includes("NYSE AMERICAN") || u.includes("NYSE MKT")) return "NYSE American";
  if (u.includes("CBOE")) return "Cboe";
  const base = raw.split(/[,-]/)[0].trim();
  return base.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
