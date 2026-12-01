import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Info } from "lucide-react";
import { prettyDate } from "@/lib/dates";
import { storiesMentioning } from "@/lib/data";
import { getProfile, getQuote } from "@/lib/stocks";
import { bigMoney, exchangeName, mentionNames, money, moveSentence, normalizeSymbol, shortName } from "@/lib/stockText";

type Params = { params: Promise<{ symbol: string }> };

export async function generateMetadata({ params }: Params) {
  const symbol = normalizeSymbol((await params).symbol);
  return { title: `${symbol ?? "Stock"} · Decoded` };
}

const TERMS = [
  { term: "Ticker", definition: "The short code a stock trades under, like AAPL for Apple. It's how you find a company on a market." },
  { term: "Share price", definition: "What one small piece of the company costs to buy right now. It changes all day while the market is open." },
  { term: "Last close", definition: "The price when the market closed on the last trading day. Today's move is measured from here." },
  { term: "Market value", definition: "The price of one share times every share that exists. It's a rough way to size up how big a company is." },
  { term: "IPO", definition: "Short for initial public offering: the day a company first sold shares that anyone could buy." },
];

const asOf = (unix: number) =>
  new Date(unix * 1000).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " Central";

export default async function StockPage({ params }: Params) {
  const symbol = normalizeSymbol((await params).symbol);
  if (!symbol) notFound();
  const [profile, quote] = await Promise.all([getProfile(symbol), getQuote(symbol)]);
  if (!profile && !quote) notFound();

  const name = profile?.name ?? symbol;
  const short = shortName(name) || symbol;
  const stories = profile ? await storiesMentioning(mentionNames(name)) : [];
  const up = (quote?.change ?? 0) >= 0;
  const facts: { label: string; value: string; note: string }[] = [];
  if (profile?.marketCapMillions) facts.push({ label: "Market value", value: bigMoney(profile.marketCapMillions), note: "What all of its shares are worth added together." });
  if (profile?.industry) facts.push({ label: "Industry", value: profile.industry, note: "The kind of business it's in." });
  if (profile?.ipo) facts.push({ label: "Went public", value: new Date(`${profile.ipo}T12:00:00Z`).getUTCFullYear().toString(), note: "The year of its IPO." });
  if (profile?.exchange) facts.push({ label: "Trades on", value: exchangeName(profile.exchange), note: "The stock market where its shares are bought and sold." });

  return (
    <article className="mx-auto max-w-2xl">
      <div className="flex items-center gap-4">
        {profile?.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.logo} alt="" className="size-14 shrink-0 rounded-xl border border-line bg-card object-contain p-1.5" />
        )}
        <div className="min-w-0">
          <p className="label">Stock lookup</p>
          <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{name}</h1>
          <p className="mt-1 text-sm text-muted">
            Ticker <span className="chip ml-1">{symbol}</span>
          </p>
        </div>
      </div>

      {quote ? (
        <section className="card mt-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="font-serif text-4xl font-semibold tabular-nums">{money(quote.price)}</span>
            <span className={`text-lg font-semibold tabular-nums ${up ? "text-up" : "text-down"}`}>
              {up ? "▲" : "▼"} {money(Math.abs(quote.change))} ({Math.abs(quote.changePct).toFixed(2)}%)
            </span>
          </div>
          <p className="mt-3 leading-relaxed text-ink-2">{moveSentence(short, quote.price, quote.change, quote.changePct, quote.prevClose)}</p>
          {quote.low > 0 && quote.high > 0 && (
            <p className="mt-2 text-sm leading-relaxed text-ink-2">
              Today it has traded between {money(quote.low)} and {money(quote.high)}. Prices move all day as people buy and sell, so small swings are normal.
            </p>
          )}
          <p className="mt-3 text-xs text-muted">Price as of {asOf(quote.at)}. Prices may be delayed.</p>
        </section>
      ) : (
        <p className="card mt-6 p-5 text-ink-2">We couldn&apos;t load a price for {symbol} right now. Please try again in a minute.</p>
      )}

      {facts.length > 0 && (
        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          {facts.map((f) => (
            <div key={f.label} className="card p-4">
              <p className="label">{f.label}</p>
              <p className="mt-1 font-serif text-xl font-semibold">{f.value}</p>
              <p className="mt-1 text-sm text-muted">{f.note}</p>
            </div>
          ))}
        </section>
      )}
      {profile?.website && (
        <a href={profile.website} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-signal hover:underline">
          Company website <ExternalLink className="size-3.5" />
        </a>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold">{short} in Decoded</h2>
        {stories.length ? (
          <ul className="mt-3 space-y-3">
            {stories.map((s) => (
              <li key={s.id}>
                <Link href={`/story/${s.id}`} className="card block p-4 transition hover:border-signal">
                  <p className="text-xs text-muted">
                    {prettyDate(s.feed_date)} · {s.category}
                  </p>
                  <p className="mt-1 font-serif text-lg font-semibold leading-snug">{s.headline_plain}</p>
                  <p className="mt-1 text-sm text-ink-2">{s.tldr}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-ink-2">No recent Decoded stories mention {short}. When one does, it will show up here.</p>
        )}
      </section>

      <section className="card mt-8 p-5 sm:p-6">
        <h2 className="font-serif text-xl font-semibold">Words on this page</h2>
        <dl className="mt-3 space-y-3">
          {TERMS.map((t) => (
            <div key={t.term}>
              <dt className="font-semibold">{t.term}</dt>
              <dd className="text-sm leading-relaxed text-ink-2">{t.definition}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-6 flex gap-2 rounded-xl border border-dashed border-line p-4 text-sm leading-relaxed text-ink-2">
        <Info className="mt-0.5 size-4 shrink-0 text-muted" />
        This page explains what a stock is doing. It isn&apos;t advice to buy, sell or hold anything. A price going up or down on one day says little about where it goes
        next.
      </p>
    </article>
  );
}
