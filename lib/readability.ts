// Readability and fact-check helpers used by scripts/validate.ts.
// Flesch-Kincaid grade level and Flesch reading ease are standard published formulas:
//   grade = 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59
//   ease  = 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)

const WORD = /[A-Za-z]+(?:['’][A-Za-z]+)*|\d[\d,.]*%?/g;

/** Estimated syllables in one English word (vowel-group heuristic, the usual approach for Flesch scores). */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 1; // numbers count as one syllable, which slightly understates source difficulty
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

export function words(text: string): string[] {
  return text.match(WORD) ?? [];
}

/** Sentences end in . ! or ? (decimals like 7.74 and abbreviations like U.S. are not counted as breaks). */
export function sentenceCount(text: string): number {
  const cleaned = text.replace(/\b(?:[A-Z]\.){2,}/g, "X").replace(/(\d)\.(\d)/g, "$1$2");
  const parts = cleaned.split(/[.!?]+(?:\s|$)|\n+/).filter((s) => words(s).length > 0);
  return Math.max(1, parts.length);
}

export type Readability = { words: number; sentences: number; wordsPerSentence: number; syllablesPerWord: number; grade: number; ease: number };

export function readability(text: string): Readability {
  const w = words(text);
  const n = Math.max(1, w.length);
  const s = sentenceCount(text);
  const syl = w.reduce((sum, x) => sum + syllables(x), 0);
  const wps = n / s;
  const spw = syl / n;
  return {
    words: w.length,
    sentences: s,
    wordsPerSentence: round(wps),
    syllablesPerWord: round(spw, 2),
    grade: round(0.39 * wps + 11.8 * spw - 15.59),
    ease: round(206.835 - 1.015 * wps - 84.6 * spw),
  };
}

/** Numbers written with digits, normalized so "2,300", "$2.2" and "4%" compare as 2300, 2.2 and 4. */
export function numbersIn(text: string): string[] {
  const found = text.match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  return [...new Set(found.map((x) => String(Number(x.replace(/,/g, "")))))];
}

/** Numbers in the decoded text that never appear in the source. Each one needs a human check. */
export function unsupportedNumbers(decoded: string, source: string): string[] {
  const allowed = new Set(numbersIn(source));
  return numbersIn(decoded).filter((n) => !allowed.has(n));
}

const round = (x: number, digits = 1) => Math.round(x * 10 ** digits) / 10 ** digits;
