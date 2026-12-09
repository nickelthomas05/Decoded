import { GraduationCap } from "lucide-react";
import { LEVELS, POINTS, type Progress } from "@/lib/levels";

/** The reader's knowledge level, progress to the next one, and how points are earned. */
export function LevelCard({ progress, compact = false }: { progress: Progress; compact?: boolean }) {
  const { level, name, next, toNext, points } = progress;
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
            <strong className="text-ink">{next.points - points} points</strong> to level {next.level}, {next.name}.
          </>
        ) : (
          "Top level reached. Nicely done."
        )}
      </p>
      {!compact && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-chip p-3">
              <p className="font-serif text-2xl font-semibold tabular-nums">{progress.wordsLearned}</p>
              <p className="text-ink-2">words learned</p>
            </div>
            <div className="rounded-xl bg-chip p-3">
              <p className="font-serif text-2xl font-semibold tabular-nums">{progress.correctAnswers}</p>
              <p className="text-ink-2">quiz answers right</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">
            Earn {POINTS.word} points for each new word you learn and {POINTS.correct} for each daily quiz question you get right. Levels:{" "}
            {LEVELS.map((l) => l.name).join(" → ")}.
          </p>
        </>
      )}
    </section>
  );
}
