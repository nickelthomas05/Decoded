import Link from "next/link";
import { Flame, GraduationCap, Sparkles } from "lucide-react";

const NAV = [
  { href: "/", label: "Briefing" },
  { href: "/swipe", label: "Swipe" },
  { href: "/quiz", label: "Daily quiz" },
  { href: "/archive", label: "Archive" },
  { href: "/glossary", label: "Glossary" },
  { href: "/playground", label: "Playground" },
];

export function Header({
  email,
  streak,
  level,
  authEnabled,
  plus,
}: {
  email: string | null;
  streak: number;
  level: number | null;
  authEnabled: boolean;
  plus: boolean;
}) {
  const nav = email ? [...NAV, { href: "/me", label: "My progress" }] : NAV;
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-serif text-2xl font-semibold tracking-tight">
            Decoded<span className="text-signal">.</span>
          </span>
          <span className="hidden text-xs text-muted md:inline">Finance news, translated.</span>
        </Link>
        <nav className="ml-auto flex items-center gap-1 text-sm">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="hidden rounded-full px-3 py-1.5 font-medium text-ink-2 hover:bg-chip sm:inline-block">
              {n.label}
            </Link>
          ))}
          {authEnabled && !plus && (
            <Link href="/pricing" className="ml-1 inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-semibold text-signal hover:bg-signal-soft">
              <Sparkles className="size-4" /> <span className="hidden sm:inline">Get</span> Plus
            </Link>
          )}
          {email ? (
            <Link
              href="/me"
              className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-signal-soft px-3 py-1.5 font-semibold text-signal hover:ring-2 hover:ring-signal/30"
              title="My progress: level and streak"
            >
              {plus && <Sparkles className="size-3.5" aria-label="Plus member" />}
              {level !== null && (
                <>
                  <GraduationCap className="size-4" />
                  <span>
                    <span className="sr-only">Level </span>
                    {level}
                  </span>
                  <span className="text-signal/40" aria-hidden>
                    ·
                  </span>
                </>
              )}
              <Flame className="size-4" />
              {streak}
              <span className="sr-only">day streak</span>
            </Link>
          ) : authEnabled ? (
            <Link href="/login" className="btn btn-primary ml-1 py-1.5">
              Sign in
            </Link>
          ) : null}
        </nav>
      </div>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line px-4 py-1.5 text-sm sm:hidden">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="shrink-0 rounded-full px-3 py-1 font-medium text-ink-2 hover:bg-chip">
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
