"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { setTermKnown } from "@/app/actions";
import { segmentText, type Term } from "@/lib/terms";

/**
 * Paragraphs with finance terms highlighted; tapping one shows its definition underneath.
 * Terms the reader already knows (`known` slugs) lose the highlighter but stay tappable.
 */
export function TermText({ text, terms, known = [], signedIn = false }: { text: string; terms: Term[]; known?: string[]; signedIn?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [knownSet, setKnownSet] = useState(() => new Set(known));
  const [pending, start] = useTransition();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  const toggleKnown = (slug: string) => {
    const next = !knownSet.has(slug);
    setKnownSet((s) => {
      const copy = new Set(s);
      if (next) copy.add(slug);
      else copy.delete(slug);
      return copy;
    });
    start(async () => {
      await setTermKnown(slug, next);
      router.refresh();
    });
  };

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  // Each term is highlighted once across the whole story, so segment the full text and split paragraphs after.
  const segments = segmentText(text, terms);
  const paragraphs: (typeof segments)[] = [[]];
  for (const seg of segments) {
    if (seg.term) {
      paragraphs.at(-1)!.push(seg);
      continue;
    }
    const parts = seg.text.split(/\n\s*\n/);
    parts.forEach((p, i) => {
      if (i > 0) paragraphs.push([]);
      if (p) paragraphs.at(-1)!.push({ text: p });
    });
  }

  return (
    <div ref={ref} className="space-y-4 text-[1.08rem] leading-[1.75] text-ink">
      {paragraphs
        .filter((p) => p.some((s) => s.text.trim()))
        .map((p, i) => {
          const openTerm = p.find((s) => s.term?.slug === open)?.term;
          return (
            <div key={i}>
              <p>
                {p.map((s, j) =>
                  s.term ? (
                    <button
                      key={j}
                      type="button"
                      className={knownSet.has(s.term.slug) ? "term term-known" : "term"}
                      aria-expanded={open === s.term.slug}
                      onClick={() => setOpen(open === s.term!.slug ? null : s.term!.slug)}
                    >
                      {s.text}
                    </button>
                  ) : (
                    <span key={j}>{s.text}</span>
                  ),
                )}
              </p>
              {openTerm && (
                <div role="note" className="mt-2 rounded-xl border-l-4 border-signal bg-signal-soft px-4 py-2.5 text-sm leading-relaxed">
                  <span className="font-semibold">{openTerm.term}: </span>
                  {openTerm.definition}
                  {signedIn && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => toggleKnown(openTerm.slug)}
                      className="ml-2 font-semibold text-signal underline-offset-2 hover:underline disabled:opacity-60"
                    >
                      {knownSet.has(openTerm.slug) ? "Highlight it again" : "I know this one"}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}
