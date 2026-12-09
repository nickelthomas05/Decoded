import { BriefingItem } from "@/components/StoryBits";
import { GlanceRow, PlusSideCard, StreakCard, TermOfTheDay, WeatherCard } from "@/components/SidePanels";
import Link from "next/link";
import { feedDate, prettyDate, timeAgo } from "@/lib/dates";
import { getBriefing, getViewer, latestFeedDate, termOfTheDay } from "@/lib/data";
import { getGauges } from "@/lib/market";
import { supabaseConfigured } from "@/lib/supabase/server";
import { KNOWLEDGE_LABEL, pickForYou } from "@/lib/onboarding";
import { LevelCard } from "@/components/LevelCard";
import { getProgress } from "@/lib/data";

const TOP_COUNT = 7;

export default async function Home() {
  const date = await latestFeedDate();
  const [stories, viewer, gauges, term] = await Promise.all([
    date ? getBriefing(date) : Promise.resolve([]),
    getViewer(),
    getGauges(),
    termOfTheDay(),
  ]);
  const today = feedDate();
  const minutes = Math.max(1, Math.round(stories.reduce((m, s) => m + s.simple.split(/\s+/).length, 0) / 200));
  const updatedAt = stories.reduce<string | null>((max, s) => (!max || s.created_at > max ? s.created_at : max), null);
  const profile = viewer.profile;
  const progress = viewer.user ? await getProgress() : null;
  // Stories picked from the reader's topics come first and aren't repeated below. Numbering runs on as one list.
  const forYou = pickForYou(stories, profile?.topics ?? []);
  const rest = stories.filter((s) => !forYou.includes(s));
  const start = forYou.length;
  // The briefing grows through the day: the biggest stories lead, and the rest follow under "More from today".
  const topCount = Math.max(3, TOP_COUNT - start);
  const top = rest.slice(0, topCount);
  const more = rest.slice(topCount);
  const doneToday = viewer.profile?.last_quiz_date === today;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section>
        <header className="mb-5">
          <p className="label">{date ? prettyDate(date) : prettyDate(today)}</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Today&apos;s Briefing</h1>
          {stories.length > 0 && (
            <p className="mt-2 text-ink-2">
              {stories.length} stories that moved money, explained without the jargon. About {minutes} min to read all of them.
              {date === today && updatedAt && <span className="text-muted"> Updated {timeAgo(updatedAt)}.</span>}
              {date !== today && <span className="text-muted"> Today&apos;s first stories post around 7 a.m. Central, with updates through the evening.</span>}
            </p>
          )}
        </header>

        {stories.length > 0 && <GlanceRow gauges={gauges} term={term} signedIn={!!viewer.user} streak={viewer.streak} doneToday={doneToday} />}

        {viewer.user && !profile?.onboarded_at && (
          <Link href="/welcome" className="card mb-5 block bg-signal-soft p-4 text-sm hover:border-signal">
            <strong className="text-ink">Make Decoded yours.</strong> <span className="text-ink-2">Take the one-minute setup quiz and we&apos;ll put the stories you care about first →</span>
          </Link>
        )}

        {forYou.length > 0 && (
          <section className="mb-8">
            <h2 className="label mb-1">Picked for you</h2>
            <p className="mb-3 text-sm text-ink-2">
              From your topics: {profile!.topics.join(", ")}
              {profile?.knowledge_level && <> · Level: {KNOWLEDGE_LABEL[profile.knowledge_level].name}</>} ·{" "}
              <Link href="/welcome" className="underline hover:text-signal">
                change
              </Link>
            </p>
            <ol className="space-y-3">
              {forYou.map((s, i) => (
                <li key={s.id}>
                  <BriefingItem story={s} n={i + 1} />
                </li>
              ))}
            </ol>
          </section>
        )}

        {stories.length ? (
          <>
            {start > 0 && <h2 className="label mb-3">The rest of today</h2>}
            <ol className="space-y-3">
              {top.map((s, i) => (
                <li key={s.id}>
                  <BriefingItem story={s} n={start + i + 1} />
                </li>
              ))}
            </ol>
            {more.length > 0 && (
              <>
                <h2 className="label mt-8 mb-3">More from today</h2>
                <ol className="space-y-3">
                  {more.map((s, i) => (
                    <li key={s.id}>
                      <BriefingItem story={s} n={start + topCount + i + 1} />
                    </li>
                  ))}
                </ol>
              </>
            )}
            <Link href="/archive" className="mt-6 block rounded-xl border border-dashed border-line p-4 text-sm text-ink-2 hover:border-signal">
              <strong className="text-ink">Missed a day?</strong> Past briefings are saved in the archive →
            </Link>
            {viewer.authEnabled && !viewer.plus && (
              <div className="mt-6 lg:hidden">
                <PlusSideCard />
              </div>
            )}
          </>
        ) : (
          <div className="card p-8 text-center text-ink-2">
            <p className="font-serif text-xl font-semibold text-ink">The first briefing is on its way.</p>
            <p className="mt-2 text-sm">
              {supabaseConfigured()
                ? "Stories start appearing around 7 a.m. Central and keep coming through the day."
                : "Connect Supabase and run the daily job to fill the feed (see README)."}
            </p>
          </div>
        )}
      </section>

      <aside className="hidden space-y-4 lg:block">
        <WeatherCard gauges={gauges} />
        <StreakCard signedIn={!!viewer.user} streak={viewer.streak} doneToday={doneToday} />
        {progress && <LevelCard progress={progress} compact />}
        <TermOfTheDay term={term} />
        {viewer.authEnabled && !viewer.plus && <PlusSideCard />}
        <section className="rounded-2xl border border-dashed border-line p-5 text-sm leading-relaxed text-ink-2">
          <p className="label mb-2">How we decode</p>
          Through the day we pick the stories that matter most from free news sources, then rewrite them in plain English. Tap any
          <span className="term mx-1">highlighted</span>
          word for a quick definition, and every story links to the original.
        </section>
      </aside>
    </div>
  );
}
