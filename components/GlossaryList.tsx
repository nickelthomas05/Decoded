"use client";

import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import type { Term } from "@/lib/terms";

export function GlossaryList({ terms, searchable, learned = [] }: { terms: Term[]; searchable: boolean; learned?: string[] }) {
  const known = useMemo(() => new Set(learned), [learned]);
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hits = needle ? terms.filter((t) => t.term.toLowerCase().includes(needle) || t.definition.toLowerCase().includes(needle)) : terms;
    const map = new Map<string, Term[]>();
    for (const t of hits) {
      const letter = /[a-z]/i.test(t.term[0]) ? t.term[0].toUpperCase() : "#";
      map.set(letter, [...(map.get(letter) ?? []), t]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [terms, q]);

  if (!terms.length) return <p className="card mt-6 p-6 text-ink-2">Terms show up here as stories are decoded.</p>;

  return (
    <>
      {searchable && (
        <label className="relative mt-6 block">
          <span className="sr-only">Search terms</span>
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, e.g. “inflation”" className="input rounded-full py-2.5 pl-10" />
        </label>
      )}
      {groups.length === 0 && <p className="mt-6 text-ink-2">No terms match “{q}”.</p>}
      <div className="mt-6 space-y-8">
        {groups.map(([letter, list]) => (
          <section key={letter}>
            <h2 className="mb-3 font-serif text-2xl font-semibold text-signal">{letter}</h2>
            <dl className="space-y-3">
              {list.map((t) => (
                <div key={t.slug} id={t.slug} className="card scroll-mt-24 p-4 target:border-signal">
                  <dt className="flex flex-wrap items-center gap-2 font-semibold">
                    {t.term}
                    {known.has(t.slug) && (
                      <span className="chip bg-signal-soft text-signal">
                        <Check className="size-3" /> Learned
                      </span>
                    )}
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink-2">{t.definition}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}
