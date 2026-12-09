import Link from "next/link";
import { CloudLightning, CloudRain, CloudSun, Cloud, Flame, Sparkles, Sun } from "lucide-react";
import { formatPrice, PLUS, PLUS_FEATURES } from "@/lib/plans";
import type { Gauge } from "@/lib/weather";
import { marketWeather } from "@/lib/weather";
import type { Term } from "@/lib/terms";

const ICONS = { sunny: Sun, partly: CloudSun, cloudy: Cloud, rain: CloudRain, storm: CloudLightning };

export function WeatherCard({ gauges }: { gauges: Gauge[] }) {
  const spy = gauges.find((g) => g.symbol === "SPY");
  if (!spy) return null;
  const w = marketWeather(spy.changePct);
  const Icon = ICONS[w.kind];
  return (
    <section className="card p-5">
      <p className="label">Market weather</p>
      <div className="mt-2 flex items-center gap-3">
        <Icon className="size-9 text-signal" strokeWidth={1.6} />
        <p className="font-serif text-2xl font-semibold">{w.title}</p>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">{w.line}</p>
      <p className="mt-3 text-xs text-muted">Based on today&apos;s move in the S&amp;P 500, the most common stand-in for “the market.”</p>
    </section>
  );
}

export function TermOfTheDay({ term }: { term: Term | null }) {
  if (!term) return null;
  return (
    <section className="card p-5">
      <p className="label">Term of the day</p>
      <p className="mt-2 font-serif text-2xl font-semibold">
        <span className="term">{term.term}</span>
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">{term.definition}</p>
      <Link href={`/glossary#${term.slug}`} className="mt-3 inline-block text-sm font-semibold text-signal hover:underline">
        See the full glossary →
      </Link>
    </section>
  );
}

export function StreakCard({ signedIn, streak, doneToday }: { signedIn: boolean; streak: number; doneToday: boolean }) {
  return (
    <section className="card bg-signal-soft p-5">
      <p className="label">Daily quiz</p>
      <div className="mt-2 flex items-center gap-2">
        <Flame className="size-7 text-signal" />
        <p className="font-serif text-2xl font-semibold">{signedIn ? `${streak}-day streak` : "Build a streak"}</p>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">
        {doneToday
          ? "You finished today's quiz. Come back tomorrow to keep it going."
          : "A few quick questions on today's stories. Take it once a day to grow your streak."}
      </p>
      <Link href={signedIn ? "/quiz" : "/login?next=/quiz"} className="btn btn-primary mt-4 w-full">
        {doneToday ? "See your results" : signedIn ? "Take today's quiz" : "Sign in to play"}
      </Link>
    </section>
  );
}

export function PlusSideCard() {
  return (
    <section className="card p-5">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-signal">
        <Sparkles className="size-4" /> {PLUS.name}
      </p>
      <ul className="mt-3 space-y-1.5 text-sm text-ink-2">
        {PLUS_FEATURES.slice(1).map((f) => (
          <li key={f}>· {f}</li>
        ))}
      </ul>
      <Link href="/pricing" className="btn btn-ghost mt-4 w-full">
        {formatPrice(PLUS.priceCents)}/month · Learn more
      </Link>
    </section>
  );
}

/**
 * Phones only: the sidebar's quick cards as one swipeable row under the headline, so they aren't buried below every story.
 */
export function GlanceRow({ gauges, term, signedIn, streak, doneToday }: { gauges: Gauge[]; term: Term | null; signedIn: boolean; streak: number; doneToday: boolean }) {
  const spy = gauges.find((g) => g.symbol === "SPY");
  const w = spy ? marketWeather(spy.changePct) : null;
  const Icon = w ? ICONS[w.kind] : null;
  const tile = "card flex w-[15.5rem] shrink-0 snap-start flex-col p-4";
  return (
    <div className="no-scrollbar -mx-4 mb-6 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:hidden" aria-label="Today at a glance">
      <Link href={signedIn ? "/quiz" : "/login?next=/quiz"} className={`${tile} bg-signal-soft hover:border-signal`}>
        <p className="label">Daily quiz</p>
        <p className="mt-1.5 flex items-center gap-1.5 font-serif text-xl font-semibold">
          <Flame className="size-5 text-signal" />
          {signedIn ? `${streak}-day streak` : "Build a streak"}
        </p>
        <p className="mt-auto pt-2 text-sm font-semibold text-signal">{doneToday ? "See your results →" : signedIn ? "Take today's quiz →" : "Sign in to play →"}</p>
      </Link>
      {w && Icon && (
        <div className={tile}>
          <p className="label">Market weather</p>
          <p className="mt-1.5 flex items-center gap-1.5 font-serif text-xl font-semibold">
            <Icon className="size-5 text-signal" strokeWidth={1.8} />
            {w.title}
          </p>
          <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink-2">{w.line}</p>
        </div>
      )}
      {term && (
        <Link href={`/glossary#${term.slug}`} className={`${tile} hover:border-signal`}>
          <p className="label">Term of the day</p>
          <p className="mt-1.5 font-serif text-xl font-semibold">
            <span className="term">{term.term}</span>
          </p>
          <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink-2">{term.definition}</p>
        </Link>
      )}
    </div>
  );
}
