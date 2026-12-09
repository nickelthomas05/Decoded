"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { ArrowRight, BookOpen, Building2, ChevronDown, Cpu, Flame, Globe, Landmark, PiggyBank, Scale, TrendingUp, Wallet, X, type LucideIcon } from "lucide-react";
import { BigDealMeter } from "@/components/StoryBits";
import type { Story } from "@/lib/data";
import { timeAgo } from "@/lib/dates";
import { growSavings, money } from "@/lib/playground";
import type { Card } from "@/lib/swipe";
import type { Term } from "@/lib/terms";
import type { CheckResult } from "../quiz/actions";
import { Choices, Feedback, type Checked } from "../quiz/QuizClient";

export type SwipeQuestion = { id: string; storyId: string; question: string; options: string[] };
type Deck = Card<Story, SwipeQuestion, Term>[];

/** A color and icon per category, so each card is recognizable at a glance without photos. */
const CATEGORY: Record<string, { color: string; icon: LucideIcon }> = {
  Markets: { color: "#0d8a5f", icon: TrendingUp },
  Economy: { color: "#2563eb", icon: Landmark },
  Companies: { color: "#7c3aed", icon: Building2 },
  Tech: { color: "#0891b2", icon: Cpu },
  Crypto: { color: "#d97706", icon: Wallet },
  Policy: { color: "#b91c1c", icon: Scale },
  "Personal Finance": { color: "#db2777", icon: PiggyBank },
  World: { color: "#4b5563", icon: Globe },
};
const categoryOf = (c: string) => CATEGORY[c] ?? CATEGORY.World;

export function SwipeFeed({
  deck,
  dateLabel,
  signedIn,
  locked,
  check,
}: {
  deck: Deck;
  dateLabel: string;
  signedIn: boolean;
  locked: Record<string, Checked>;
  check: (id: string, chosen: number) => Promise<CheckResult>;
}) {
  const router = useRouter();
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = useCallback((to: number) => {
    const el = scroller.current;
    if (!el) return;
    const next = Math.max(0, Math.min(deck.length - 1, to));
    el.scrollTo({ top: next * el.clientHeight, behavior: "smooth" });
  }, [deck.length]);

  // Full-screen like a phone app: lock the page behind, support arrow keys and Escape.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    scroller.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("input, textarea")) return;
      // Space should still press a focused button or link, so only treat it as "next" elsewhere.
      if (e.key === " " && target?.closest("button, a")) return;
      if (["ArrowDown", "PageDown", "j", " "].includes(e.key)) {
        e.preventDefault();
        go(index + 1);
      } else if (["ArrowUp", "PageUp", "k"].includes(e.key)) {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "Escape") router.push("/");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, index, router]);

  const onScroll = () => {
    const el = scroller.current;
    if (el) setIndex(Math.round(el.scrollTop / el.clientHeight));
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper">
      <div className="flex items-center gap-3 border-b border-line bg-card px-4 py-2.5">
        <Link href="/" aria-label="Close swipe view" className="grid size-9 place-items-center rounded-full hover:bg-chip">
          <X className="size-5" />
        </Link>
        <div className="flex-1">
          <p className="text-xs font-semibold text-muted">Decoded · {dateLabel}</p>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full rounded-full bg-signal transition-[width] duration-300" style={{ width: `${((index + 1) / deck.length) * 100}%` }} />
          </div>
        </div>
        <span className="text-xs tabular-nums text-muted">
          {index + 1}/{deck.length}
        </span>
      </div>

      <div
        ref={scroller}
        tabIndex={-1}
        onScroll={onScroll}
        className="no-scrollbar flex-1 snap-y snap-mandatory overflow-y-scroll overscroll-contain outline-none"
        aria-label="Swipe up for the next card"
      >
        {deck.map((card, i) => (
          <section key={card.key} className="no-scrollbar flex h-full snap-start snap-always overflow-y-auto px-4 py-6" aria-roledescription="card" aria-label={`Card ${i + 1} of ${deck.length}`}>
            <div className="m-auto w-full max-w-md">
              <CardBody card={card} signedIn={signedIn} locked={locked} check={check} onNext={() => go(i + 1)} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function CardBody({
  card,
  signedIn,
  locked,
  check,
  onNext,
}: {
  card: Deck[number];
  signedIn: boolean;
  locked: Record<string, Checked>;
  check: (id: string, chosen: number) => Promise<CheckResult>;
  onNext: () => void;
}) {
  switch (card.kind) {
    case "intro":
      return (
        <Shell>
          <p className="label">Today in money</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight">
            {card.count} stories.
            <br />
            About {Math.max(1, Math.round(card.count * 0.25))} minutes.
          </h1>
          <p className="mt-3 text-ink-2">One card at a time, with a few quick questions along the way. Swipe up or press ↓ to start.</p>
          <NextButton onNext={onNext} label="Start" />
        </Shell>
      );
    case "story":
      return <StoryCard story={card.story} n={card.n} onNext={onNext} />;
    case "quiz":
      return <QuizCard question={card.question} signedIn={signedIn} initial={locked[card.question.id]} check={check} onNext={onNext} />;
    case "word":
      return (
        <Shell>
          <p className="label flex items-center gap-1.5">
            <BookOpen className="size-4" /> Word of the day
          </p>
          <h2 className="mt-3 font-serif text-4xl font-semibold">{card.term.term}</h2>
          <p className="mt-3 text-lg leading-relaxed text-ink-2">{card.term.definition}</p>
          <Link href="/glossary" className="mt-4 inline-block text-sm font-semibold text-signal hover:underline">
            See every word in the glossary →
          </Link>
          <NextButton onNext={onNext} />
        </Shell>
      );
    case "money":
      return <MoneyCard onNext={onNext} />;
    case "end":
      return (
        <Shell>
          <p className="label">That&apos;s everything</p>
          <h2 className="mt-2 font-serif text-4xl font-semibold leading-tight">You&apos;re caught up.</h2>
          <p className="mt-3 text-ink-2">New stories land through the day. Check back this afternoon, or test what you just read.</p>
          <div className="mt-6 flex flex-col gap-3">
            <Link href={signedIn ? "/quiz" : "/login?next=/quiz"} className="btn btn-primary">
              <Flame className="size-4" /> {signedIn ? "Finish today's quiz" : "Sign in for the daily quiz"}
            </Link>
            <Link href="/" className="btn btn-ghost">
              Back to the briefing
            </Link>
          </div>
        </Shell>
      );
  }
}

function Shell({ children, accent }: { children: ReactNode; accent?: string }) {
  return (
    <div className="card relative overflow-hidden p-6 sm:p-7" style={accent ? { borderTop: `5px solid ${accent}` } : undefined}>
      {children}
    </div>
  );
}

function NextButton({ onNext, label = "Next" }: { onNext: () => void; label?: string }) {
  return (
    <button type="button" onClick={onNext} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
      <ChevronDown className="size-4 animate-bounce" /> {label}
    </button>
  );
}

function StoryCard({ story, n, onNext }: { story: Story; n: number; onNext: () => void }) {
  const { color, icon: Icon } = categoryOf(story.category);
  return (
    <Shell accent={color}>
      <Icon aria-hidden className="pointer-events-none absolute -right-6 -top-6 size-40 opacity-[0.06]" style={{ color }} />
      <div className="flex flex-wrap items-center gap-3">
        <span className="chip" style={{ color, background: `${color}1a` }}>
          <Icon className="size-3.5" /> {story.category}
        </span>
        <BigDealMeter value={story.importance} />
      </div>
      <p className="mt-4 text-xs font-semibold tabular-nums text-muted">Story {n}</p>
      <h2 className="mt-1 font-serif text-[1.9rem] font-semibold leading-tight">{story.headline_plain}</h2>
      <p className="mt-3 text-lg leading-relaxed text-ink-2">{story.tldr}</p>
      {story.why_it_matters[0] && (
        <p className="mt-4 rounded-xl bg-chip p-3.5 text-sm leading-relaxed">
          <span className="font-semibold">Why it matters: </span>
          {story.why_it_matters[0]}
        </p>
      )}
      <div className="mt-5 flex items-center justify-between gap-3">
        <Link href={`/story/${story.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline" style={{ color }}>
          Read the full story <ArrowRight className="size-4" />
        </Link>
        <span className="text-xs text-muted">
          {story.source} · {timeAgo(story.published_at)}
        </span>
      </div>
      <NextButton onNext={onNext} />
    </Shell>
  );
}

function QuizCard({
  question,
  signedIn,
  initial,
  check,
  onNext,
}: {
  question: SwipeQuestion;
  signedIn: boolean;
  initial?: Checked;
  check: (id: string, chosen: number) => Promise<CheckResult>;
  onNext: () => void;
}) {
  const [checked, setChecked] = useState<Checked | undefined>(initial);
  const [learned, setLearned] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const pick = (i: number) =>
    start(async () => {
      setError(null);
      const r = await check(question.id, i);
      if (!r.ok) return setError(r.error);
      setChecked({ chosen: r.chosen, answer_index: r.answer_index, correct: r.correct, explanation: r.explanation });
      setLearned(r.learned);
    });

  return (
    <Shell accent="var(--signal)">
      <p className="label flex items-center gap-1.5">
        <Flame className="size-4 text-signal" /> Quick check
      </p>
      <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">{question.question}</h2>
      {signedIn ? (
        <>
          <Choices options={question.options} checked={checked} pending={pending} onPick={pick} />
          {checked && <Feedback checked={checked} learned={learned} />}
          {error && <p className="mt-3 text-sm text-down">{error}</p>}
          {checked && <p className="mt-3 text-xs text-muted">This counts toward today&apos;s quiz and your streak.</p>}
        </>
      ) : (
        <>
          <ul className="mt-4 space-y-2 text-sm text-ink-2">
            {question.options.map((o, i) => (
              <li key={i} className="rounded-xl border border-line px-4 py-2.5">
                <span className="mr-2 font-bold">{"ABCD"[i]}</span>
                {o}
              </li>
            ))}
          </ul>
          <Link href="/login?next=/swipe" className="btn btn-primary mt-4 w-full">
            Sign in to answer and build a streak
          </Link>
        </>
      )}
      <NextButton onNext={onNext} />
    </Shell>
  );
}

function MoneyCard({ onNext }: { onNext: () => void }) {
  const early = growSavings(0, 100, 7, 40).at(-1)!.balance;
  const late = growSavings(0, 100, 7, 30).at(-1)!.balance;
  return (
    <Shell accent="#db2777">
      <p className="label flex items-center gap-1.5">
        <PiggyBank className="size-4" /> Money fact
      </p>
      <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">$100 a month, invested until 65 at a 7% average return:</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-signal-soft p-4">
          <p className="text-xs text-muted">Start at 25</p>
          <p className="font-serif text-2xl font-semibold text-up">{money(early)}</p>
        </div>
        <div className="rounded-xl bg-chip p-4">
          <p className="text-xs text-muted">Start at 35</p>
          <p className="font-serif text-2xl font-semibold">{money(late)}</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-2">
        Ten extra years makes a {money(early - late)} difference. That&apos;s compound interest. It works at any age: the best time to start is the earliest you can.
      </p>
      <Link href="/playground" className="mt-4 inline-block text-sm font-semibold text-signal hover:underline">
        Try your own numbers in the Playground →
      </Link>
      <NextButton onNext={onNext} />
    </Shell>
  );
}
