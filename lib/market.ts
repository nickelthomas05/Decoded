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
  { symbol: "AAPL", label: "Apple", what: "Maker of the iPhone, Mac and AirPods, and one of the most valuable companies in the world." },
  { symbol: "NVDA", label: "Nvidia", what: "Makes the computer chips that power most AI. Its stock often moves the whole market." },
  { symbol: "MSFT", label: "Microsoft", what: "Windows, Office, Xbox and a huge cloud business that rents computing power to other companies." },
  { symbol: "AMZN", label: "Amazon", what: "The online store, plus Amazon Web Services, which runs a big share of the internet's websites and apps." },
  { symbol: "GOOGL", label: "Alphabet", what: "Google's parent company: search, YouTube, Android and the ads that pay for them." },
  { symbol: "META", label: "Meta", what: "Facebook, Instagram and WhatsApp. Almost all its money comes from ads." },
  { symbol: "TSLA", label: "Tesla", what: "The best-known electric car maker. Its stock is famous for big swings." },
  { symbol: "JPM", label: "JPMorgan", what: "The biggest U.S. bank. How it's doing is a good hint about how borrowers and businesses are doing." },
  { symbol: "GLD", label: "Gold", what: "Tracks the price of gold, which people often buy when they're nervous about the economy." },
  { symbol: "USO", label: "Oil", what: "Tracks the price of oil. When oil rises, gas and shipping usually cost more soon after." },
  { symbol: "BINANCE:ETHUSDT", label: "Ethereum", what: "The second-biggest cryptocurrency. Many crypto apps and tokens are built on top of it." },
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
