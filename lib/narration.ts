/** Turns a story into text a voice model reads naturally, split into chunks the model handles well. */

export type NarrationStory = { headline_plain: string; tldr: string; simple: string; why_it_matters: string[] };

/** Fix the things a voice model reads wrong: "US" as "us", "$5B", "3.2%", "Q3", "vs." */
export function speakable(text: string): string {
  return text
    .replace(/\bU\.?S\.?(?=[\s,;:)]|$)/g, "U.S.")
    .replace(/\bU\.?K\.?(?=[\s,;:)]|$)/g, "U.K.")
    .replace(/\bEU\b/g, "E.U.")
    .replace(/\$(\d[\d,]*(?:\.\d+)?)\s*(trillion|billion|million|thousand)\b/gi, "$1 $2 dollars")
    .replace(/\$(\d[\d,]*(?:\.\d+)?)\s*([TBMK])\b/g, (_, n: string, u: string) => `${n} ${({ T: "trillion", B: "billion", M: "million", K: "thousand" } as Record<string, string>)[u]} dollars`)
    .replace(/(\d)\s?%/g, "$1 percent")
    .replace(/\bQ([1-4])\b/g, (_, q: string) => `the ${["first", "second", "third", "fourth"][Number(q) - 1]} quarter`)
    .replace(/\bvs\.?(?=\s)/gi, "versus")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

/** What the narrator reads, in the order the story page shows it. */
export function narrationSections(s: NarrationStory): string[] {
  return [s.headline_plain, s.tldr, s.simple, s.why_it_matters.length ? `Why it matters. ${s.why_it_matters.join(" ")}` : ""]
    .map(speakable)
    .filter(Boolean);
}

/** Group sentences into chunks of at most `max` characters so each one stays within the model's limit. */
export function chunk(text: string, max = 320): string[] {
  const sentences = text.split(/(?<=[.!?]["”’)]*)\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if (cur && cur.length + 1 + s.length > max) {
      out.push(cur);
      cur = s;
    } else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}
