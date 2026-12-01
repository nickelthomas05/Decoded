import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PlusPrompt } from "@/components/PlusPrompt";
import { BriefingItem } from "@/components/StoryBits";
import { prettyDate } from "@/lib/dates";
import { getBriefing, getViewer } from "@/lib/data";

export default async function PastBriefing({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();
  const [viewer, stories] = await Promise.all([getViewer(), getBriefing(date)]);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/archive" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All past briefings
      </Link>
      <p className="label">{prettyDate(date)}</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">The briefing</h1>
      {stories.length ? (
        <ol className="mt-6 space-y-3">
          {stories.map((s, i) => (
            <li key={s.id}>
              <BriefingItem story={s} n={i + 1} />
            </li>
          ))}
        </ol>
      ) : viewer.plus ? (
        <p className="card mt-6 p-6 text-ink-2">No briefing was published that day.</p>
      ) : (
        <PlusPrompt className="mt-6" title="This briefing is in the archive" body="The last 7 days are free. Decoded Plus opens every briefing before that." signedIn={!!viewer.user} />
      )}
    </div>
  );
}
