import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { getViewer } from "@/lib/data";
import { formatPrice, FREE_FEATURES, PLUS, PLUS_FEATURES } from "@/lib/plans";
import { stripeConfigured, stripeTestMode } from "@/lib/stripe";

export const metadata = { title: "Decoded Plus" };

export default async function Pricing({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [viewer, sp] = await Promise.all([getViewer(), searchParams]);
  const billing = stripeConfigured();

  return (
    <div className="mx-auto max-w-4xl">
      <div className="text-center">
        <p className="label">Membership</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Go deeper with Decoded Plus</h1>
        <p className="mx-auto mt-3 max-w-xl text-ink-2">
          The daily briefing is free and always will be. Plus is for when you want the whole story, every past briefing, and more ways to practice.
        </p>
      </div>

      {sp.checkout === "canceled" && <Notice>Checkout was canceled. You haven&apos;t been charged.</Notice>}
      {sp.error === "checkout" && (
        <Notice tone="error">
          Checkout couldn&apos;t start (step: {sp.step ?? "unknown"}
          {sp.reason ? `, ${sp.reason}` : ""}). Check the Stripe setup in the README.
        </Notice>
      )}

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="card p-6">
          <p className="font-serif text-2xl font-semibold">Free</p>
          <p className="mt-1 text-3xl font-semibold">
            $0<span className="text-base font-normal text-muted"> forever</span>
          </p>
          <Features items={FREE_FEATURES} />
          <Link href="/" className="btn btn-ghost mt-6 w-full">
            Read today&apos;s briefing
          </Link>
        </section>

        <section className="card relative border-signal p-6 ring-1 ring-signal">
          <span className="chip absolute -top-3 right-5 bg-signal text-paper">
            <Sparkles className="size-3" /> Plus
          </span>
          <p className="font-serif text-2xl font-semibold">{PLUS.name}</p>
          <p className="mt-1 text-3xl font-semibold">
            {formatPrice(PLUS.priceCents)}
            <span className="text-base font-normal text-muted"> / month</span>
          </p>
          <Features items={PLUS_FEATURES} />
          {viewer.plus ? (
            <form action="/api/stripe/portal" method="post" className="mt-6">
              <button className="btn btn-ghost w-full">You&apos;re a member · Manage billing</button>
            </form>
          ) : !viewer.user ? (
            <Link href="/login?next=/pricing" className="btn btn-primary mt-6 w-full">
              Sign in to join
            </Link>
          ) : billing ? (
            <form action="/api/stripe/checkout" method="post" className="mt-6">
              <button className="btn btn-primary w-full">Join Plus</button>
            </form>
          ) : (
            <p className="mt-6 text-sm text-down">Payments aren&apos;t set up yet. Add the Stripe keys to .env.local (see README).</p>
          )}
          <p className="mt-3 text-center text-xs text-muted">Cancel any time. You keep Plus until the end of the month you paid for.</p>
        </section>
      </div>

      {billing && stripeTestMode() && (
        <p className="mt-6 rounded-xl border border-dashed border-line p-4 text-center text-sm text-ink-2">
          <strong className="text-ink">Test mode:</strong> no real money moves. At checkout, use card 4242 4242 4242 4242, any future date, and any CVC.
        </p>
      )}
    </div>
  );
}

function Features({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 space-y-2.5">
      {items.map((f) => (
        <li key={f} className="flex gap-2.5 text-ink-2">
          <Check className="mt-0.5 size-4 shrink-0 text-signal" />
          {f}
        </li>
      ))}
    </ul>
  );
}

function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "error" }) {
  return <p className={`card mx-auto mt-6 max-w-xl p-4 text-center text-sm ${tone === "error" ? "text-down" : "text-ink-2"}`}>{children}</p>;
}
