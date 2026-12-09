import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import { LevelSwitch } from "@/components/LevelSwitch";
import { ListenButton } from "@/components/ListenButton";
import { readableSourceUrl } from "@/lib/source-link";
import { PlusPrompt } from "@/components/PlusPrompt";
import { BigDealMeter } from "@/components/StoryBits";
import { TermText } from "@/components/TermText";
import { prettyDate, timeAgo } from "@/lib/dates";
import { getDetailed, getLearnedSlugs, getLevel, getStory, getViewer } from "@/lib/data";
import { supabaseConfigured } from "@/lib/supabase/server";

export default async function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConfigured()) notFound();
  const { id } = await params;
  const [found, level, viewer] = await Promise.all([getStory(id), getLevel(), getViewer()]);
  if (!found) notFound();

  if (found.kind === "locked") {
    const t = found.teaser;
    return (
      <article className="mx-auto max-w-2xl">
        <BackLink />
        <span className="chip mb-3">{t.category}</span>
        <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{t.headline_plain}</h1>
        <p className="mt-3 text-lg leading-relaxed text-ink-2">{t.tldr}</p>
        <p className="mt-3 text-sm text-muted">From the {prettyDate(t.feed_date)} briefing</p>
        <PlusPrompt className="mt-8" title="This story is in the archive" body="The last 7 days of briefings are free. Older stories are part of Decoded Plus." signedIn={!!viewer.user} />
      </article>
    );
  }

  const { story, terms } = found;
  const showDetailed = viewer.plus && level === "detailed";
  const [detailed, learned] = await Promise.all([
    showDetailed ? getDetailed(story.id) : Promise.resolve(null),
    viewer.user ? getLearnedSlugs(terms.map((t) => t.slug)) : Promise.resolve([] as string[]),
  ]);
  const body = detailed ?? story.simple;
  // Words the reader has already shown they know get toned down, so the story spends its attention on new ones.
  const known = new Set(learned);
  const newTerms = terms.filter((t) => !known.has(t.slug));
  const knownTerms = terms.filter((t) => known.has(t.slug));

  return (
    <article className="mx-auto max-w-2xl">
      <BackLink />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="chip">{story.category}</span>
        <BigDealMeter value={story.importance} />
      </div>
      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{story.headline_plain}</h1>
      <p className="mt-3 text-lg leading-relaxed text-ink-2">{story.tldr}</p>
      <p className="mt-3 text-sm text-muted">
        {prettyDate(story.feed_date)} · Decoded from {story.source} · {timeAgo(story.published_at)}
      </p>

      <div className="my-6 flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
        <ListenButton
          key={detailed ? "detailed" : "simple"}
          parts={[story.headline_plain, story.tldr, body, story.why_it_matters.length ? "Why it matters." : "", ...story.why_it_matters]}
          audioUrl={story.audio_url}
          audioSeconds={story.audio_seconds}
          note={detailed ? "Narrating the Simple version" : undefined}
        />
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted">How much detail?</span>
          <LevelSwitch level={detailed ? "detailed" : "simple"} plus={viewer.plus} />
        </div>
      </div>

      <TermText text={body} terms={terms} known={learned} signedIn={!!viewer.user} />
      {terms.length > 0 && (
        <p className="mt-4 text-xs text-muted">
          Tip: tap a highlighted word to see what it means.
          {knownTerms.length > 0 && " Words you already know have a dotted underline instead."}
        </p>
      )}

      {!viewer.plus && (
        <Link href="/pricing" className="mt-6 flex items-center gap-3 rounded-xl border border-dashed border-line p-4 text-sm text-ink-2 hover:border-signal">
          <Lock className="size-4 shrink-0 text-signal" />
          <span>
            Want the full story? The <strong className="text-ink">Detailed</strong> version adds context on why it happened and what could come next. It&apos;s part of
            Decoded Plus.
          </span>
        </Link>
      )}

      <section className="card mt-8 p-5 sm:p-6">
        <h2 className="font-serif text-xl font-semibold">Why it matters to you</h2>
        <ul className="mt-3 space-y-2.5">
          {story.why_it_matters.map((w, i) => (
            <li key={i} className="flex gap-3 leading-relaxed text-ink-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-signal" />
              {w}
            </li>
          ))}
        </ul>
      </section>

      {newTerms.length > 0 && (
        <section className="mt-6">
          <h2 className="label mb-3">{knownTerms.length ? "New words in this story" : "Words in this story"}</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {newTerms.map((t) => (
              <div key={t.slug} className="rounded-xl border border-line p-3.5">
                <dt className="font-semibold">{t.term}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-ink-2">{t.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {knownTerms.length > 0 && (
        <details className="mt-4 rounded-xl border border-dashed border-line p-3.5 text-sm">
          <summary className="cursor-pointer font-semibold text-ink-2">
            Words you already know ({knownTerms.map((t) => t.term).join(", ")})
          </summary>
          <dl className="mt-3 space-y-2">
            {knownTerms.map((t) => (
              <div key={t.slug}>
                <dt className="inline font-semibold">{t.term}: </dt>
                <dd className="inline text-ink-2">{t.definition}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <a href={readableSourceUrl(story)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
          Read the original at {story.source} <ExternalLink className="size-4" />
        </a>
        <Link href="/quiz" className="btn btn-primary">
          Test yourself in today&apos;s quiz
        </Link>
      </div>
      <p className="mt-3 text-xs text-muted">Original headline: “{story.original_headline}”</p>
    </article>
  );
}

function BackLink() {
  return (
    <Link href="/" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
      <ArrowLeft className="size-4" /> Back to the briefing
    </Link>
  );
}
