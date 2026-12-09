export type Term = { slug: string; term: string; definition: string };
export type Segment = { text: string; term?: Term };

export const slugify = (term: string) =>
  term
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Split `text` into plain and term segments so the UI can make terms tappable.
 * Matching is case-insensitive on whole words, prefers the longest term
 * ("interest rate" over "rate"), and highlights only the first appearance of each term.
 */
export function segmentText(text: string, terms: Term[]): Segment[] {
  const usable = terms.filter((t) => t.term.trim().length > 1).sort((a, b) => b.term.length - a.term.length);
  if (!usable.length) return [{ text }];

  const byLower = new Map(usable.map((t) => [t.term.toLowerCase(), t]));
  const re = new RegExp(`(?<![\\w-])(${usable.map((t) => escape(t.term)).join("|")})(?![\\w-])`, "gi");

  const out: Segment[] = [];
  const used = new Set<string>();
  let last = 0;
  for (const m of text.matchAll(re)) {
    const term = byLower.get(m[0].toLowerCase());
    if (!term || used.has(term.slug)) continue;
    used.add(term.slug);
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], term });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/**
 * Terms a quiz question tests: those named in the question or its correct answer.
 * Getting the question right counts as knowing them.
 */
export function termsTestedBy(question: string, correctOption: string, terms: Term[]): Term[] {
  return segmentText(`${question}\n${correctOption}`, terms).flatMap((s) => (s.term ? [s.term] : []));
}
