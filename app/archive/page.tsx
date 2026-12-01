import Link from "next/link";
import { Lock } from "lucide-react";
import { PlusPrompt } from "@/components/PlusPrompt";
import { prettyDate } from "@/lib/dates";
import { getArchive, getViewer } from "@/lib/data";

export const metadata = { title: "Archive · Decoded" };

export default async function Archive() {
  const viewer = await getViewer();
  const days = await getArchive(viewer.plus);
  return (
    <div className="mx-auto max-w-3xl">
      <p className="label">Archive</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Past briefings</h1>
      <p className="mt-2 text-ink-2">
        Catch up on anything you missed. The last 30 briefings live here{viewer.plus ? "." : ", and the last 7 days are free to read."}
      </p>

      {!viewer.plus && (
        <PlusPrompt
          className="mt-6"
          title="Go further back"
          body="The last 7 days are always free. Decoded Plus opens the full archive, so a missed day never means a missed story."
          signedIn={!!viewer.user}
        />
      )}

      {days.length === 0 ? (
        <p className="card mt-6 p-6 text-ink-2">Past briefings show up here after the first few days.</p>
      ) : (
        <ol className="mt-6 space-y-3">
          {days.map((d) => {
            const inner = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-serif text-xl font-semibold">{prettyDate(d.date)}</p>
                  <span className="flex items-center gap-1.5 text-sm text-muted">
                    {!d.open && <Lock className="size-3.5" />}
                    {d.count} stories
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-sm text-ink-2">
                  {d.headlines.slice(0, 3).map((h, i) => (
                    <li key={i} className="truncate">
                      · {h}
                    </li>
                  ))}
                </ul>
              </>
            );
            return (
              <li key={d.date}>
                {d.open ? (
                  <Link href={`/briefing/${d.date}`} className="card block p-5 transition hover:border-signal">
                    {inner}
                  </Link>
                ) : (
                  <div className="card p-5 opacity-80">{inner}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
