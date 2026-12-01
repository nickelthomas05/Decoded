"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import type { SearchHit } from "@/lib/stockText";

/** Search box that opens under the market strip. Picking a result opens that stock's plain-English page. */
export function StockSearch({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  useEffect(() => input.current?.focus(), []);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setHits([]);
      setState("idle");
      return;
    }
    setState("loading");
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/stocks/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const { results } = (await res.json()) as { results: SearchHit[] };
        setHits(results);
        setState("done");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setState("error");
      }
    }, 250);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q]);

  const go = (symbol: string) => {
    onClose();
    router.push(`/stocks/${encodeURIComponent(symbol)}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
      <div className="card p-3">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (hits[0]) go(hits[0].symbol);
          }}
          className="relative"
        >
          <label htmlFor="stock-search" className="sr-only">
            Search for a company or ticker
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            id="stock-search"
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            placeholder="Search a company or ticker, e.g. “Apple” or “AAPL”"
            autoComplete="off"
            className="input rounded-full py-2.5 pl-10 pr-10"
          />
          <button type="button" onClick={onClose} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted hover:bg-chip" aria-label="Close search">
            <X className="size-4" />
          </button>
        </form>

        {state === "loading" && <p className="px-2 pt-3 text-sm text-muted">Searching…</p>}
        {state === "error" && <p className="px-2 pt-3 text-sm text-muted">Search isn&apos;t working right now. Please try again in a minute.</p>}
        {state === "done" && hits.length === 0 && <p className="px-2 pt-3 text-sm text-muted">No U.S. stocks or funds match “{q.trim()}”.</p>}
        {hits.length > 0 && state !== "loading" && (
          <ul className="mt-2 divide-y divide-line">
            {hits.map((h) => (
              <li key={h.symbol}>
                <Link
                  href={`/stocks/${encodeURIComponent(h.symbol)}`}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-chip"
                >
                  <span className="w-16 shrink-0 font-semibold tabular-nums">{h.symbol}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-2">{h.name}</span>
                  <span className="chip shrink-0">{h.type}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {state === "idle" && (
          <p className="px-2 pt-3 text-sm text-muted">
            A <strong className="text-ink-2">ticker</strong> is the short code a stock trades under, like AAPL for Apple. Type a name or a ticker to look one up.
          </p>
        )}
      </div>
    </div>
  );
}
