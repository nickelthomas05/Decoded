"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Sparkles } from "lucide-react";
import { AGE_RANGES, KNOWLEDGE_LABEL, type AgeRange, type Knowledge } from "@/lib/onboarding";
import { saveOnboarding } from "./actions";

type Question = { id: string; question: string; options: string[] };

export function WelcomeClient({
  questions,
  categories,
  initial,
}: {
  questions: Question[];
  categories: string[];
  initial: { age: string | null; topics: string[] };
}) {
  // Steps: 0 = age, 1..n = knowledge questions, n+1 = topics.
  const [step, setStep] = useState(0);
  const [age, setAge] = useState<AgeRange | null>((AGE_RANGES as readonly string[]).includes(initial.age ?? "") ? (initial.age as AgeRange) : null);
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1));
  const [topics, setTopics] = useState<string[]>(initial.topics);
  const [result, setResult] = useState<{ level: Knowledge; correct: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const total = questions.length + 2;
  const qIndex = step - 1;
  const onTopics = step === questions.length + 1;

  if (result) {
    const info = KNOWLEDGE_LABEL[result.level];
    return (
      <div className="card mt-6 bg-signal-soft p-6">
        <Sparkles className="size-6 text-signal" />
        <p className="label mt-3">Your level</p>
        <p className="mt-1 font-serif text-3xl font-semibold">{info.name}</p>
        <p className="mt-2 text-ink-2">
          You got {result.correct} of {questions.length} right. {info.blurb}
        </p>
        {topics.length > 0 && <p className="mt-2 text-sm text-ink-2">Your topics ({topics.join(", ")}) will show up first under “Picked for you.”</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary">
            Go to today&apos;s briefing
          </Link>
          <Link href="/playground" className="btn btn-ghost">
            Try the Playground
          </Link>
        </div>
      </div>
    );
  }

  const canNext = step === 0 ? age !== null : true;
  const finish = () =>
    start(async () => {
      setError(null);
      const r = await saveOnboarding({ age, answers, topics });
      if (!r.ok) return setError(r.error);
      setResult({ level: r.level, correct: r.correct });
    });

  const choice = (selected: boolean) =>
    `flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${selected ? "border-signal bg-signal-soft" : "border-line hover:bg-chip"}`;

  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-1.5" aria-label={`Step ${step + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-signal" : "bg-line"}`} />
        ))}
      </div>
      <div className="card p-5 sm:p-6">
        {step === 0 && (
          <>
            <p className="text-xs text-muted">About you</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">How old are you?</h2>
            <p className="mt-1 text-sm text-ink-2">We use this only to pick examples that fit your life, like student loans and a first job, a mortgage and raising kids, or retirement savings.</p>
            <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-6" role="radiogroup">
              {AGE_RANGES.map((a) => (
                <button key={a} type="button" role="radio" aria-checked={age === a} onClick={() => setAge(a)} className={`${choice(age === a)} justify-center font-semibold`}>
                  {a}
                </button>
              ))}
            </div>
          </>
        )}

        {qIndex >= 0 && qIndex < questions.length && (
          <>
            <p className="text-xs text-muted">
              Quick check {qIndex + 1} of {questions.length} · it&apos;s fine to skip
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">{questions[qIndex].question}</h2>
            <div className="mt-5 space-y-2.5" role="radiogroup">
              {questions[qIndex].options.map((opt, i) => {
                const selected = answers[qIndex] === i;
                return (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAnswers(answers.map((a, j) => (j === qIndex ? i : a)))}
                    className={choice(selected)}
                  >
                    <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold ${selected ? "border-signal bg-signal text-paper" : "border-line"}`}>
                      {"ABCD"[i]}
                    </span>
                    <span className="leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {onTopics && (
          <>
            <p className="text-xs text-muted">Your interests</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">What do you want to hear about most?</h2>
            <p className="mt-1 text-sm text-ink-2">Pick as many as you like. You&apos;ll still see every big story.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {categories.map((c) => {
                const on = topics.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTopics(on ? topics.filter((t) => t !== c) : [...topics, c])}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      on ? "border-signal bg-signal text-paper" : "border-line hover:bg-chip"
                    }`}
                  >
                    {on && <Check className="size-3.5" />} {c}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {error && <p className="mt-4 text-sm text-down">{error}</p>}
        <div className="mt-6 flex justify-between gap-3">
          <button type="button" className="btn btn-ghost" disabled={step === 0 || pending} onClick={() => setStep(step - 1)}>
            Back
          </button>
          {onTopics ? (
            <button type="button" className="btn btn-primary" disabled={pending} onClick={finish}>
              {pending ? "Saving…" : "See my level"}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
              {qIndex >= 0 && answers[qIndex] === -1 ? "Skip" : "Next"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
