import "server-only";
import { env } from "./env";

import type { Gauge } from "./weather";

export type { Gauge };

/** Market gauges, each with a one-line plain-English explanation. ETFs stand in for the indexes on Finnhub's free tier. */
const GAUGES = [
  { symbol: "SPY", label: "S&P 500", what: "The 500 biggest U.S. companies. The most common way to say how “the market” did." },
  { symbol: "QQQ", label: "Nasdaq-100", what: "100 large companies, mostly tech: Apple, Microsoft, Nvidia and friends." },
  { symbol: "DIA", label: "Dow Jones", what: "30 well-known U.S. companies. The oldest market scoreboard still in use." },
  { symbol: "BINANCE:BTCUSDT", label: "Bitcoin", what: "The biggest cryptocurrency. It trades all day, every day, and swings much more than stocks." },
];

export async function getGauges(): Promise<Gauge[]> {
  const key = env.finnhubKey;
  if (!key) return [];
  const results = await Promise.all(
    GAUGES.map(async (g) => {
      try {
        const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(g.symbol)}&token=${key}`, {
          next: { revalidate: 60 },
          signal: AbortSignal.timeout(5_000),
        });
        if (!res.ok) return null;
        const q = await res.json();
        if (!q?.c) return null;
        return { ...g, price: q.c as number, changePct: (q.dp as number) ?? 0 };
      } catch {
        return null;
      }
    }),
  );
  return results.filter((g): g is Gauge => g !== null);
}
