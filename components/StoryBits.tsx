import Link from "next/link";
import { timeAgo } from "@/lib/dates";
import type { Story } from "@/lib/data";

const BIG_DEAL = ["", "Minor", "Worth knowing", "Notable", "Big deal", "Huge deal"];

/** Five-segment "how big a deal is this?" meter. */
export function BigDealMeter({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted" title={`Importance ${value} of 5`}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`h-2.5 w-1.5 rounded-sm ${i <= value ? "bg-signal" : "bg-line"}`} />
        ))}
      </span>
      {BIG_DEAL[value] ?? ""}
    </span>
  );
}

/** One numbered entry in the day's briefing. */
export function BriefingItem({ story, n }: { story: Story; n: number }) {
  return (
    <Link href={`/story/${story.id}`} className="card group flex gap-4 p-4 transition hover:border-signal sm:gap-5 sm:p-5">
      <span className="font-serif text-4xl font-semibold leading-none text-signal/70 tabular-nums sm:text-5xl">{n}</span>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="chip">{story.category}</span>
          <BigDealMeter value={story.importance} />
        </div>
        <h2 className="font-serif text-xl font-semibold leading-snug group-hover:underline sm:text-[1.35rem]">{story.headline_plain}</h2>
        <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-2">{story.tldr}</p>
        <p className="mt-2 text-xs text-muted">
          Decoded from {story.source} · {timeAgo(story.published_at)}
        </p>
      </div>
    </Link>
  );
}
