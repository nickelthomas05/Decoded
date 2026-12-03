// Validation for the capstone: is Decoded easier to read than its sources, and does it stick to the source facts?
// Usage: npm run validate   (writes validation/results.md and validation/results.json)
//
// Data:
//  1. Full comparisons: every story whose source headline + summary we still have on disk
//     (briefings/<date>/published.jsonl, plus each day's latest briefing.json matched to candidates.json).
//  2. Headline comparisons: every story in Supabase (original headline vs. Decoded's plain headline).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { RawNews } from "../lib/news";
import { readability, unsupportedNumbers } from "../lib/readability";
import type { Briefing } from "../lib/schemas";
import { scriptAdminClient } from "../lib/store";

type Pair = {
  date: string;
  url: string;
  source: string;
  srcHeadline: string;
  srcSummary: string;
  headline_plain: string;
  tldr: string;
  simple: string;
  detailed: string;
  why_it_matters: string[];
  terms: { term: string }[];
  quiz: { answer_index: number }[];
};

function loadPairs(): Pair[] {
  const pairs = new Map<string, Pair>();
  if (!existsSync("briefings")) return [];
  for (const date of readdirSync("briefings").sort()) {
    const dir = path.join("briefings", date);
    const add = (date: string, src: { url: string; source: string; headline: string; summary: string }, d: Omit<Pair, "date" | "url" | "source" | "srcHeadline" | "srcSummary">) =>
      pairs.set(src.url, { date, url: src.url, source: src.source, srcHeadline: src.headline, srcSummary: src.summary, ...d });

    const log = path.join(dir, "published.jsonl");
    if (existsSync(log)) {
      for (const line of readFileSync(log, "utf8").split("\n").filter(Boolean)) {
        const r = JSON.parse(line);
        add(date, r, r);
      }
    }
    const b = path.join(dir, "briefing.json");
    const c = path.join(dir, "candidates.json");
    if (existsSync(b) && existsSync(c)) {
      const { candidates } = JSON.parse(readFileSync(c, "utf8")) as { candidates: RawNews[] };
      const byUrl = new Map(candidates.map((x) => [x.url, x]));
      for (const s of (JSON.parse(readFileSync(b, "utf8")) as Briefing).stories) {
        const src = byUrl.get(s.url);
        if (src && !pairs.has(s.url)) add(date, src, s);
      }
    }
  }
  return [...pairs.values()];
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const r1 = (x: number) => Math.round(x * 10) / 10;

async function main() {
  const pairs = loadPairs();
  const stories = pairs.map((p) => {
    const src = readability(`${p.srcHeadline}. ${p.srcSummary}`);
    const simple = readability(`${p.headline_plain} ${p.tldr} ${p.simple}`);
    const detailed = readability(p.detailed);
    const decodedText = [p.headline_plain, p.tldr, p.simple, p.detailed, ...p.why_it_matters].join(" ");
    return {
      date: p.date,
      source: p.source,
      headline: p.headline_plain,
      sourceGrade: src.grade,
      simpleGrade: simple.grade,
      detailedGrade: detailed.grade,
      sourceEase: src.ease,
      simpleEase: simple.ease,
      sourceWordsPerSentence: src.wordsPerSentence,
      simpleWordsPerSentence: simple.wordsPerSentence,
      termsExplained: p.terms.length,
      whyItMatters: p.why_it_matters.length,
      quizQuestions: p.quiz.length,
      numbersToCheck: unsupportedNumbers(decodedText, `${p.srcHeadline} ${p.srcSummary}`),
    };
  });

  // Headlines for every story in the database, including runs whose source summaries were not kept.
  let headlines: { n: number; original: number; plain: number; easier: number } | null = null;
  const db = scriptAdminClient();
  if (db) {
    const { data, error } = await db.from("stories").select("original_headline, headline_plain");
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    const g = rows.map((r) => ({ o: readability(r.original_headline).grade, p: readability(r.headline_plain).grade }));
    headlines = { n: rows.length, original: r1(mean(g.map((x) => x.o))), plain: r1(mean(g.map((x) => x.p))), easier: g.filter((x) => x.p < x.o).length };
  }

  const quizPositions = [0, 1, 2, 3].map((i) => pairs.flatMap((p) => p.quiz).filter((q) => q.answer_index === i).length);
  const n = stories.length;
  const summary = {
    generatedAt: new Date().toISOString(),
    storiesCompared: n,
    dates: [...new Set(stories.map((s) => s.date))],
    grade: {
      sourceMean: r1(mean(stories.map((s) => s.sourceGrade))),
      simpleMean: r1(mean(stories.map((s) => s.simpleGrade))),
      detailedMean: r1(mean(stories.map((s) => s.detailedGrade))),
      sourceMedian: r1(median(stories.map((s) => s.sourceGrade))),
      simpleMedian: r1(median(stories.map((s) => s.simpleGrade))),
      simpleLowerThanSource: stories.filter((s) => s.simpleGrade < s.sourceGrade).length,
    },
    ease: { sourceMean: r1(mean(stories.map((s) => s.sourceEase))), simpleMean: r1(mean(stories.map((s) => s.simpleEase))) },
    wordsPerSentence: {
      source: r1(mean(stories.map((s) => s.sourceWordsPerSentence))),
      simple: r1(mean(stories.map((s) => s.simpleWordsPerSentence))),
    },
    termsExplained: { total: stories.reduce((a, s) => a + s.termsExplained, 0), perStory: r1(mean(stories.map((s) => s.termsExplained))) },
    quiz: { questions: quizPositions.reduce((a, b) => a + b, 0), answerPositions: quizPositions },
    numbersCheck: {
      storiesClean: stories.filter((s) => !s.numbersToCheck.length).length,
      flagged: stories.filter((s) => s.numbersToCheck.length).map((s) => ({ headline: s.headline, numbers: s.numbersToCheck })),
    },
    headlines,
  };

  mkdirSync("validation", { recursive: true });
  writeFileSync("validation/results.json", JSON.stringify({ summary, stories }, null, 2));
  writeFileSync("validation/results.md", markdown(summary, stories));
  console.log(JSON.stringify(summary, null, 2));
}

function markdown(s: ReturnType<typeof Object>, stories: Record<string, unknown>[]): string {
  const S = s as {
    generatedAt: string;
    storiesCompared: number;
    dates: string[];
    grade: Record<string, number>;
    ease: Record<string, number>;
    wordsPerSentence: Record<string, number>;
    termsExplained: Record<string, number>;
    quiz: { questions: number; answerPositions: number[] };
    numbersCheck: { storiesClean: number; flagged: { headline: string; numbers: string[] }[] };
    headlines: { n: number; original: number; plain: number; easier: number } | null;
  };
  const rows = stories
    .map((x) => `| ${x.date} | ${x.source} | ${x.headline} | ${x.sourceGrade} | ${x.simpleGrade} | ${x.detailedGrade} | ${x.termsExplained} |`)
    .join("\n");
  return `# Decoded validation results

Generated ${S.generatedAt} by \`npm run validate\`, from ${S.storiesCompared} real published stories (${S.dates.join(", ")}).

## Readability (Flesch-Kincaid grade level: lower is easier)

| | Source (headline + summary) | Decoded Simple | Decoded Detailed |
|---|---|---|---|
| Average grade level | ${S.grade.sourceMean} | ${S.grade.simpleMean} | ${S.grade.detailedMean} |
| Median grade level | ${S.grade.sourceMedian} | ${S.grade.simpleMedian} | |
| Flesch reading ease (higher is easier) | ${S.ease.sourceMean} | ${S.ease.simpleMean} | |
| Words per sentence | ${S.wordsPerSentence.source} | ${S.wordsPerSentence.simple} | |

The Simple version scored easier than its source in **${S.grade.simpleLowerThanSource} of ${S.storiesCompared}** stories.
${S.headlines ? `\nHeadlines across all ${S.headlines.n} stories in the database: original grade ${S.headlines.original}, Decoded grade ${S.headlines.plain}; Decoded's headline was easier in ${S.headlines.easier} of ${S.headlines.n}.\n` : ""}
## Learning features

- ${S.termsExplained.total} finance terms explained (${S.termsExplained.perStory} per story).
- ${S.quiz.questions} quiz questions. Correct-answer position A/B/C/D: ${S.quiz.answerPositions.join(" / ")}.

## Fact check: numbers

Every number written in Decoded's text should appear in the source headline or summary.
${S.numbersCheck.storiesClean} of ${S.storiesCompared} stories passed with no unmatched numbers.
${S.numbersCheck.flagged.length ? `\nFlagged for a human check (often a harmless rewording such as "two years" vs "24 months", or a date):\n\n${S.numbersCheck.flagged.map((f) => `- ${f.headline}: ${f.numbers.join(", ")}`).join("\n")}\n` : ""}
## Per story

| Date | Source | Decoded headline | Source grade | Simple grade | Detailed grade | Terms |
|---|---|---|---|---|---|---|
${rows}
`;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
