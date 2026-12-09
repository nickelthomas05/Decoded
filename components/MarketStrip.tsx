"use client";

import { useEffect, useState } from "react";
import { HelpCircle, Search } from "lucide-react";
import { StockSearch } from "./StockSearch";
import { marketWeather, type Gauge } from "@/lib/weather";

const REFRESH_MS = 60_000;

/** Slim live strip: the market's mood in one word, each gauge with a tap-to-explain note, and a stock search button. */
export function MarketStrip({ initial }: { initial: Gauge[] }) {
  const [gauges, setGauges] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/market");
        if (res.ok) {
          const { gauges: next } = (await res.json()) as { gauges: Gauge[] };
          if (next.length) setGauges(next);
        }
      } catch {
        // Keep showing the last good numbers.
      }
    };
    const id = setInterval(tick, REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  const spy = gauges.find((g) => g.symbol === "SPY");
  const mood = spy ? marketWeather(spy.changePct) : null;
  const active = gauges.find((g) => g.symbol === open);

  return (
    <div className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {gauges.length > 0 && (
            <span className="flex shrink-0 items-center gap-1.5 pr-1 text-xs font-semibold uppercase tracking-wide text-muted">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-signal" />
              </span>
              <span className="sr-only sm:not-sr-only">Live</span>
            </span>
          )}
          {mood && <span className="chip hidden shrink-0 sm:inline-flex">Mood: {mood.title}</span>}
          {gauges.length > 0 && (
            <div className="ticker-window min-w-0 flex-1">
              {/* Two copies side by side, slid left by one copy's width, so the loop never shows a gap. */}
              <div className={`ticker-track ${open ? "is-paused" : ""}`} style={{ animationDuration: `${Math.max(20, gauges.length * 6)}s` }}>
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex shrink-0 items-center gap-1 pr-1 sm:gap-2 sm:pr-2" aria-hidden={copy === 1 || undefined}>
                    {mood && <span className="chip shrink-0 sm:hidden">{mood.title}</span>}
                    {gauges.map((g) => {
                      const up = g.changePct >= 0;
                      return (
                        <button
                          key={g.symbol}
                          type="button"
                          tabIndex={copy === 1 ? -1 : undefined}
                          onClick={() => {
                            setOpen(open === g.symbol ? null : g.symbol);
                            setSearching(false);
                          }}
                          aria-expanded={copy === 0 ? open === g.symbol : undefined}
                          className={`flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 hover:bg-chip sm:gap-2 sm:px-2.5 ${open === g.symbol ? "bg-chip" : ""}`}
                        >
                          <span className="font-medium">{g.label}</span>
                          <span className={`font-semibold tabular-nums ${up ? "text-up" : "text-down"}`}>
                            {up ? "▲" : "▼"} {Math.abs(g.changePct).toFixed(2)}%
                          </span>
                          <HelpCircle className="hidden size-3.5 text-muted sm:block" aria-label="What is this?" />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setSearching(!searching);
            setOpen(null);
          }}
          aria-expanded={searching}
          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 font-medium transition ${
            searching ? "border-signal bg-signal-soft text-signal" : "border-line bg-card text-ink-2 hover:border-signal hover:text-ink"
          }`}
        >
          <Search className="size-3.5" />
          <span className="hidden sm:inline">Search stocks</span>
          <span className="sr-only sm:hidden">Search stocks</span>
        </button>
      </div>
      {searching && <StockSearch onClose={() => setSearching(false)} />}
      {active && !searching && (
        <div className="mx-auto max-w-6xl px-4 pb-2.5 sm:px-6">
          <p className="card px-4 py-2.5 text-sm leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">{active.label}: </span>
            {active.what}{" "}
            <span className="text-muted">
              {active.changePct >= 0 ? "Up" : "Down"} {Math.abs(active.changePct).toFixed(2)}% today, tracked with {active.symbol.replace("BINANCE:", "")} at $
              {active.price.toLocaleString("en-US", { maximumFractionDigits: 2 })}.
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
