import { redirect } from "next/navigation";
import Link from "next/link";
import { Flame, Sparkles, Trophy } from "lucide-react";
import { LevelSwitch } from "@/components/LevelSwitch";
import { prettyDate } from "@/lib/dates";
import { EmailToggle } from "@/components/EmailToggle";
import { LevelCard } from "@/components/LevelCard";
import { getLearnedTerms, getLevel, getProgress, getViewer } from "@/lib/data";
import { KNOWLEDGE_LABEL } from "@/lib/onboarding";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export const metadata = { title: "Your progress · Decoded" };

export default async function Me({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [viewer, sp] = await Promise.all([getViewer(), searchParams]);
  if (!viewer.user) redirect("/login?next=/me");
  const db = await createClient();
  const [{ data: attempts }, level, progress, learned] = await Promise.all([
    db.from("quiz_attempts").select("feed_date, score, total").order("feed_date", { ascending: false }).limit(14),
    getLevel(),
    getProgress(),
    getLearnedTerms(),
  ]);
  const SHOW_WORDS = 30;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="label">Your progress</p>
        <h1 className="mt-1 break-all font-serif text-4xl font-semibold tracking-tight">{viewer.user.email}</h1>
      </div>

      {sp.checkout === "success" && (
        <p className="card bg-signal-soft p-4 text-sm">
          Welcome to Decoded Plus. {viewer.plus ? "Your perks are unlocked." : "Your payment went through; perks unlock as soon as Stripe confirms it (usually a few seconds). Refresh if they aren't showing yet."}
        </p>
      )}
      {sp.error === "portal" && <p className="card p-4 text-sm text-down">Couldn&apos;t open billing right now. Please try again.</p>}

      <section className="card p-5">
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
          <Sparkles className="size-5 text-signal" /> Membership
        </h2>
        {viewer.complimentary && !viewer.subscription ? (
          <p className="mt-1 text-sm text-ink-2">
            Decoded Plus · complimentary
            {viewer.complimentary.expires_at
              ? `, until ${new Date(viewer.complimentary.expires_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
              : ", no end date"}
            . No payment needed.
          </p>
        ) : viewer.plus && viewer.subscription ? (
          <>
            <p className="mt-1 text-sm text-ink-2">
              Decoded Plus
              {viewer.subscription.status === "past_due" && " (payment overdue: update your card to keep Plus)"}
              {viewer.subscription.current_period_end &&
                ` · ${viewer.subscription.cancel_at_period_end ? "ends" : "renews"} ${new Date(viewer.subscription.current_period_end).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}
            </p>
            <form action="/api/stripe/portal" method="post" className="mt-3">
              <button className="btn btn-ghost">Manage billing</button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink-2">Free plan. Plus adds Detailed stories, the archive beyond the last 7 days, the whole glossary and a weekly recap quiz.</p>
            <Link href="/pricing" className="btn btn-primary mt-3">
              See Decoded Plus
            </Link>
          </>
        )}
      </section>

      {progress && <LevelCard progress={progress} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card bg-signal-soft p-5">
          <Flame className="size-6 text-signal" />
          <p className="mt-2 font-serif text-4xl font-semibold tabular-nums">{viewer.streak}</p>
          <p className="text-sm text-ink-2">day streak right now</p>
        </div>
        <div className="card p-5">
          <Trophy className="size-6 text-signal" />
          <p className="mt-2 font-serif text-4xl font-semibold tabular-nums">{viewer.profile?.longest_streak ?? 0}</p>
          <p className="text-sm text-ink-2">longest streak</p>
        </div>
      </div>

      <section className="card p-5">
        <h2 className="font-serif text-xl font-semibold">Your setup</h2>
        {viewer.profile?.onboarded_at ? (
          <p className="mt-1 text-sm text-ink-2">
            Age {viewer.profile.age_range} · {viewer.profile.knowledge_level ? KNOWLEDGE_LABEL[viewer.profile.knowledge_level].name : "No level yet"}
            {viewer.profile.topics.length > 0 && <> · Topics: {viewer.profile.topics.join(", ")}</>}
          </p>
        ) : (
          <p className="mt-1 text-sm text-ink-2">You haven&apos;t taken the setup quiz yet.</p>
        )}
        <Link href="/welcome" className="btn btn-ghost mt-3">
          {viewer.profile?.onboarded_at ? "Retake setup quiz" : "Take the setup quiz"}
        </Link>
      </section>

      <section className="card p-5">
        <EmailToggle initial={viewer.profile?.email_briefing ?? false} email={viewer.user.email ?? "your email"} />
      </section>

      <section className="card p-5">
        <h2 className="font-serif text-xl font-semibold">Reading level</h2>
        <p className="mb-3 mt-1 text-sm text-ink-2">Which version of each story you see first. You can switch on any story.</p>
        <LevelSwitch level={viewer.plus ? level : "simple"} plus={viewer.plus} />
      </section>

      <section className="card p-5">
        <h2 className="font-serif text-xl font-semibold">Words you&apos;ve learned{learned.length > 0 && ` (${learned.length})`}</h2>
        {learned.length ? (
          <>
            <p className="mt-1 text-sm text-ink-2">Stories stop highlighting these for you. Tap a word in any story to bring its highlight back.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {learned.slice(0, SHOW_WORDS).map((t) => (
                <Link key={t.slug} href={`/glossary#${t.slug}`} title={t.definition} className="chip hover:bg-signal-soft">
                  {t.term}
                </Link>
              ))}
              {learned.length > SHOW_WORDS && <span className="chip text-muted">+{learned.length - SHOW_WORDS} more</span>}
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-2">None yet. Get a quiz question right and the words it tests show up here.</p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="font-serif text-xl font-semibold">Recent quizzes</h2>
        {attempts?.length ? (
          <ul className="mt-3 divide-y divide-line">
            {attempts.map((a) => (
              <li key={a.feed_date} className="flex justify-between py-2.5 text-sm">
                <span>{prettyDate(a.feed_date)}</span>
                <span className="font-semibold tabular-nums">
                  {a.score}/{a.total}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-ink-2">No quizzes yet. Take today&apos;s to start your streak.</p>
        )}
      </section>

      <form action={signOut}>
        <button className="btn btn-ghost">Sign out</button>
      </form>
    </div>
  );
}
