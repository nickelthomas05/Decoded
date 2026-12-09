"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Flame, X } from "lucide-react";
import { LevelCard } from "@/components/LevelCard";
import type { Progress } from "@/lib/levels";
import type { CheckResult, QuestionResult, QuizResult } from "./actions";

export type QuizQuestion = { id: string; question: string; options: string[]; story: { id: string; headline: string } };
type Past = { score: number; total: number; results: QuestionResult[]; learned?: string[]; progress?: Progress; leveledUp?: boolean } | null;
/** An answer the server has already checked (and, for the daily quiz, locked in). */
export type Checked = { chosen: number; answer_index: number; correct: boolean; explanation: string };

export function QuizClient({
  questions,
  past,
  streak,
  locked = {},
  check,
  submit: submitAnswers,
}: {
  questions: QuizQuestion[];
  past: Past;
  /** null for the weekly recap, which doesn't count toward the streak. */
  streak: number | null;
  /** Answers already locked in earlier today (e.g. from the swipe feed or before a reload). */
  locked?: Record<string, Checked>;
  check: (id: string, chosen: number) => Promise<CheckResult>;
  submit: (answers: Record<string, number>) => Promise<QuizResult>;
}) {
  const firstOpen = questions.findIndex((q) => !locked[q.id]);
  const [step, setStep] = useState(firstOpen === -1 ? questions.length - 1 : firstOpen);
  const [checked, setChecked] = useState<Record<string, Checked>>(locked);
  const [learned, setLearned] = useState<string[]>([]);
  const [result, setResult] = useState<Past>(past);
  const [finalStreak, setFinalStreak] = useState(streak);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [picking, setPicking] = useState<number | null>(null);

  if (result) return <Results questions={questions} result={{ ...result, learned: [...learned, ...(result.learned ?? [])] }} streak={finalStreak} />;

  const q = questions[step];
  const done = checked[q.id];
  const last = step === questions.length - 1;
  const allDone = questions.every((x) => checked[x.id]);

  const pick = (i: number) => {
    setPicking(i); // highlight the tap right away, before the server answers
    start(async () => {
      setError(null);
      const r = await check(q.id, i);
      setPicking(null);
      if (!r.ok) return setError(r.error);
      setChecked((c) => ({ ...c, [q.id]: { chosen: r.chosen, answer_index: r.answer_index, correct: r.correct, explanation: r.explanation } }));
      if (r.learned.length) setLearned((l) => [...l, ...r.learned]);
    });
  };

  const submit = () =>
    start(async () => {
      const answers = Object.fromEntries(Object.entries(checked).map(([id, c]) => [id, c.chosen]));
      const r = await submitAnswers(answers);
      if (!r.ok) return setError(r.error);
      setFinalStreak(r.streak);
      setResult({ score: r.score, total: r.total, results: r.results, learned: r.learned, progress: r.progress, leveledUp: r.leveledUp });
    });

  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-1.5" aria-label={`Question ${step + 1} of ${questions.length}`}>
        {questions.map((x, i) => {
          const c = checked[x.id];
          return <span key={x.id} className={`h-1.5 flex-1 rounded-full ${c ? (c.correct ? "bg-up" : "bg-down") : i === step ? "bg-signal" : "bg-line"}`} />;
        })}
      </div>
      <div className="card p-5 sm:p-6">
        <p className="text-xs text-muted">
          Question {step + 1} of {questions.length} · from “{q.story.headline}”
        </p>
        <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">{q.question}</h2>
        <Choices options={q.options} checked={done} pending={pending} picking={picking} onPick={pick} />
        {done && <Feedback checked={done} learned={learned} />}
        {error && <p className="mt-4 text-sm text-down">{error}</p>}
        <div className="mt-6 flex justify-between gap-3">
          <button type="button" className="btn btn-ghost" disabled={step === 0 || pending} onClick={() => setStep(step - 1)}>
            Back
          </button>
          {last || allDone ? (
            <button type="button" className="btn btn-primary" disabled={pending || !allDone} onClick={submit}>
              {pending && allDone ? "Saving…" : "See my score"}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={!done || pending} onClick={() => setStep(step + 1)}>
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The four answer buttons. Before checking they're pickable; after, they show right and wrong. */
export function Choices({ options, checked, pending, picking = null, onPick }: { options: string[]; checked?: Checked; pending: boolean; picking?: number | null; onPick: (i: number) => void }) {
  return (
    <div className="mt-5 space-y-2.5" role="radiogroup">
      {options.map((opt, i) => {
        const right = checked && i === checked.answer_index;
        const wrongPick = checked && i === checked.chosen && !checked.correct;
        const tapped = !checked && picking === i;
        const tone = right
          ? "border-up bg-signal-soft"
          : wrongPick
            ? "border-down bg-chip"
            : checked
              ? "border-line opacity-60"
              : tapped
                ? "border-ink bg-chip ring-2 ring-ink/20"
                : picking !== null && !checked
                  ? "border-line opacity-60"
                  : "border-line hover:bg-chip";
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={checked?.chosen === i}
            disabled={!!checked || pending}
            onClick={() => onPick(i)}
            className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition disabled:cursor-default ${tone} ${tapped ? "animate-pulse" : ""}`}
          >
            <span
              className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold ${
                right ? "border-up bg-up text-paper" : wrongPick ? "border-down bg-down text-paper" : "border-line"
              }`}
            >
              {right ? <Check className="size-3.5" /> : wrongPick ? <X className="size-3.5" /> : "ABCD"[i]}
            </span>
            <span className="leading-relaxed">{opt}</span>
          </button>
        );
      })}
    </div>
  );
}

/** "Correct!" / "Not quite" with the one-line explanation, shown right after an answer is checked. */
export function Feedback({ checked, learned = [] }: { checked: Checked; learned?: string[] }) {
  return (
    <div role="status" className={`mt-4 rounded-xl border-l-4 p-4 text-sm leading-relaxed ${checked.correct ? "border-up bg-signal-soft" : "border-down bg-chip"}`}>
      <p className={`flex items-center gap-1.5 font-semibold ${checked.correct ? "text-up" : "text-down"}`}>
        {checked.correct ? <Check className="size-4" /> : <X className="size-4" />}
        {checked.correct ? "Correct!" : "Not quite."}
      </p>
      <p className="mt-1 text-ink-2">{checked.explanation}</p>
      {checked.correct && learned.length > 0 && <p className="mt-1.5 text-xs text-muted">New word learned: {learned.at(-1)}</p>}
    </div>
  );
}

function Results({ questions, result, streak }: { questions: QuizQuestion[]; result: NonNullable<Past>; streak: number | null }) {
  const byId = new Map(result.results.map((r) => [r.id, r]));
  const pct = result.total ? result.score / result.total : 0;
  const verdict = pct === 1 ? "Perfect score." : pct >= 0.7 ? "Nicely done." : pct >= 0.4 ? "Good effort." : "Every expert started here.";
  return (
    <div className="mt-6 space-y-4">
      <div className="card flex flex-wrap items-center gap-5 bg-signal-soft p-6">
        <p className="font-serif text-5xl font-semibold tabular-nums">
          {result.score}/{result.total}
        </p>
        <div>
          <p className="font-serif text-xl font-semibold">{verdict}</p>
          <p className="mt-1 flex items-center gap-1.5 text-ink-2">
            {streak === null ? (
              "Practice round: it doesn't affect your streak. Take it again any time."
            ) : (
              <>
                <Flame className="size-4 text-signal" /> {streak}-day streak. Come back tomorrow for a new quiz.
              </>
            )}
          </p>
        </div>
      </div>
      {result.leveledUp && result.progress && (
        <p className="card border-signal bg-signal-soft p-4 text-center font-serif text-xl font-semibold">
          Level up! You&apos;re now level {result.progress.level}: {result.progress.name}.
        </p>
      )}
      {result.progress && <LevelCard progress={result.progress} compact />}
      {result.learned && result.learned.length > 0 && (
        <div className="card p-5">
          <p className="label">Words you&apos;ve learned</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {result.learned.map((t) => (
              <span key={t} className="chip bg-signal-soft text-signal">
                <Check className="size-3.5" /> {t}
              </span>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-2">You answered questions about these correctly, so stories will stop highlighting them for you. You can still tap them any time.</p>
        </div>
      )}
      {questions.map((q, n) => {
        const r = byId.get(q.id);
        if (!r) return null;
        return (
          <div key={q.id} className="card p-5">
            <p className="text-xs text-muted">Question {n + 1}</p>
            <p className="mt-1 font-semibold leading-snug">{q.question}</p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {q.options.map((opt, i) => {
                const right = i === r.answer_index;
                const picked = i === r.chosen;
                return (
                  <li key={i} className={`flex items-start gap-2 rounded-lg px-3 py-2 ${right ? "bg-signal-soft" : picked ? "bg-chip" : ""}`}>
                    {right ? <Check className="mt-0.5 size-4 shrink-0 text-up" /> : picked ? <X className="mt-0.5 size-4 shrink-0 text-down" /> : <span className="size-4 shrink-0" />}
                    <span>
                      {opt}
                      {picked && <span className="ml-1 text-muted">(your answer)</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-sm leading-relaxed text-ink-2">{r.explanation}</p>
            <Link href={`/story/${q.story.id}`} className="mt-2 inline-block text-sm font-semibold text-signal hover:underline">
              Reread the story →
            </Link>
          </div>
        );
      })}
    </div>
  );
}
