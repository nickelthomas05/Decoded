"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Flame, X } from "lucide-react";
import type { QuestionResult, QuizResult } from "./actions";

export type QuizQuestion = { id: string; question: string; options: string[]; story: { id: string; headline: string } };
type Past = { score: number; total: number; results: QuestionResult[]; learned?: string[] } | null;

export function QuizClient({
  questions,
  past,
  streak,
  submit: submitAnswers,
}: {
  questions: QuizQuestion[];
  past: Past;
  /** null for the weekly recap, which doesn't count toward the streak. */
  streak: number | null;
  submit: (answers: Record<string, number>) => Promise<QuizResult>;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Past>(past);
  const [finalStreak, setFinalStreak] = useState(streak);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (result) return <Results questions={questions} result={result} streak={finalStreak} />;

  const q = questions[step];
  const chosen = answers[q.id];
  const last = step === questions.length - 1;

  const submit = () =>
    start(async () => {
      const r = await submitAnswers(answers);
      if (!r.ok) return setError(r.error);
      setFinalStreak(r.streak);
      setResult({ score: r.score, total: r.total, results: r.results, learned: r.learned });
    });

  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-1.5" aria-label={`Question ${step + 1} of ${questions.length}`}>
        {questions.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-signal" : "bg-line"}`} />
        ))}
      </div>
      <div className="card p-5 sm:p-6">
        <p className="text-xs text-muted">
          Question {step + 1} of {questions.length} · from “{q.story.headline}”
        </p>
        <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">{q.question}</h2>
        <div className="mt-5 space-y-2.5" role="radiogroup">
          {q.options.map((opt, i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={chosen === i}
              onClick={() => setAnswers({ ...answers, [q.id]: i })}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${
                chosen === i ? "border-signal bg-signal-soft" : "border-line hover:bg-chip"
              }`}
            >
              <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold ${chosen === i ? "border-signal bg-signal text-paper" : "border-line"}`}>
                {"ABCD"[i]}
              </span>
              <span className="leading-relaxed">{opt}</span>
            </button>
          ))}
        </div>
        {error && <p className="mt-4 text-sm text-down">{error}</p>}
        <div className="mt-6 flex justify-between gap-3">
          <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Back
          </button>
          {last ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending || Object.keys(answers).length < questions.length}
              onClick={submit}
            >
              {pending ? "Checking…" : "See my score"}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={chosen === undefined} onClick={() => setStep(step + 1)}>
              Next
            </button>
          )}
        </div>
      </div>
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
