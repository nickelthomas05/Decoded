import { GraduationCap } from "lucide-react";
import { LEVELS, POINTS, type Progress } from "@/lib/levels";

/** The reader's knowledge level, progress to the next one, and how points are earned. */
export function LevelCard({ progress, compact = false }: { progress: Progress; compact?: boolean }) {
  const { level, name, next, toNext, points, pointsToGo, daysToGo } = progress;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return (
    <section className={`card ${compact ? "p-4" : "p-5"}`}>
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-signal-soft font-serif text-xl font-semibold text-signal" aria-hidden>
          {level}
        </span>
        <div className="min-w-0 flex-1">
          <p className="label flex items-center gap-1.5">
            <GraduationCap className="size-4" /> Knowledge level {level} of {LEVELS.length}
          </p>
          <p className="font-serif text-2xl font-semibold leading-tight">{name}</p>
        </div>
        <span className="text-sm tabular-nums text-muted">{points} pts</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-chip" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(toNext * 100)}>
        <div className="h-full rounded-full bg-signal" style={{ width: `${Math.max(3, toNext * 100)}%` }} />
      </div>
      <p className="mt-2 text-sm text-ink-2">
        {next ? (
          <>
            To reach level {next.level}, {next.name}:{" "}
            {pointsToGo > 0 && <strong className="text-ink">{plural(pointsToGo, "more point")}</strong>}
            {pointsToGo > 0 && daysToGo > 0 && " and "}
            {daysToGo > 0 && <strong className="text-ink">{plural(daysToGo, "more day")} of quizzes</strong>}.
          </>
        ) : (
          "Top level reached. Nicely done."
        )}
      </p>
      {!compact && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-xl bg-chip p-3">
              <p className="font-serif text-2xl font-semibold tabular-nums">{progress.wordsLearned}</p>
              <p className="text-ink-2">words learned</p>
            </div>
            <div className="rounded-xl bg-chip p-3">
              <p className="font-serif text-2xl font-semibold tabular-nums">{progress.correctAnswers}</p>
              <p className="text-ink-2">answers right</p>
            </div>
            <div className="rounded-xl bg-chip p-3">
              <p className="font-serif text-2xl font-semibold tabular-nums">{progress.quizDays}</p>
              <p className="text-ink-2">quiz days</p>
            </div>
          </div>
          <details className="mt-3 text-sm text-ink-2">
            <summary className="cursor-pointer font-semibold text-ink">How levels work</summary>
            <p className="mt-2">
              Levels are earned, not given. You get {POINTS.correct} points for each daily quiz question you get right and {POINTS.word} for
              each word you prove you know by answering a question about it. Marking a word &ldquo;I know this one&rdquo; earns nothing. Each
              level also needs a number of days with a finished quiz, so it can&apos;t be rushed in one sitting.
            </p>
            <ul className="mt-2 space-y-1">
              {LEVELS.slice(1).map((l) => (
                <li key={l.level} className={l.level <= level ? "text-up" : undefined}>
                  <span className="font-semibold">
                    {l.level}. {l.name}
                  </span>{" "}
                  · {l.points.toLocaleString()} points over {l.days}+ quiz days{l.level <= level && " ✓"}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
