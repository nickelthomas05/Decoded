"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, PLUS_PRICES, yearlySavings, type Billing } from "@/lib/plans";

type Status = "member" | "complimentary" | "signed-out" | "ready" | "unconfigured";

/** Monthly/yearly switch, the price, and the button that starts checkout for the chosen plan. */
export function PlanPicker({ status }: { status: Status }) {
  const [billing, setBilling] = useState<Billing>("yearly");
  const save = yearlySavings();
  const plan = PLUS_PRICES[billing];

  return (
    <>
      <div role="radiogroup" aria-label="Billing" className="mt-4 inline-flex rounded-full border border-line bg-paper p-1 text-sm">
        {(["monthly", "yearly"] as const).map((b) => (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={billing === b}
            onClick={() => setBilling(b)}
            className={`rounded-full px-4 py-1.5 font-semibold transition ${billing === b ? "bg-ink text-paper" : "text-ink-2 hover:bg-chip"}`}
          >
            {b === "monthly" ? "Monthly" : "Yearly"}
            {b === "yearly" && <span className={`ml-1.5 ${billing === b ? "text-hl" : "text-signal"}`}>−{save.percent}%</span>}
          </button>
        ))}
      </div>

      <p className="mt-3 text-3xl font-semibold">
        {formatPrice(plan.priceCents)}
        <span className="text-base font-normal text-muted"> / {plan.interval}</span>
      </p>
      <p className="mt-1 h-5 text-sm text-ink-2">
        {billing === "yearly"
          ? `That's ${formatPrice(save.perMonthCents)} a month. You save ${formatPrice(save.cents)} a year.`
          : `Or ${formatPrice(PLUS_PRICES.yearly.priceCents)} a year and save ${save.percent}%.`}
      </p>

      <Action status={status} billing={billing} />
      <p className="mt-3 text-center text-xs text-muted">
        Renews automatically. Cancel any time and keep Plus until the end of the {billing === "yearly" ? "year" : "month"} you paid for. See our{" "}
        <Link href="/terms" className="underline hover:text-ink">
          Terms
        </Link>
        .
      </p>
    </>
  );
}

function Action({ status, billing }: { status: Status; billing: Billing }) {
  if (status === "complimentary") return <p className="card mt-6 bg-signal-soft p-4 text-sm font-semibold">You have complimentary Plus. Everything is unlocked, no payment needed.</p>;
  if (status === "member")
    return (
      <form action="/api/stripe/portal" method="post" className="mt-6">
        <button className="btn btn-ghost w-full">You&apos;re a member · Manage billing</button>
      </form>
    );
  if (status === "signed-out")
    return (
      <Link href="/login?next=/pricing" className="btn btn-primary mt-6 w-full">
        Sign in to join
      </Link>
    );
  if (status === "unconfigured") return <p className="mt-6 text-sm text-down">Payments aren&apos;t set up yet. Add the Stripe keys to .env.local (see README).</p>;
  return (
    <form action="/api/stripe/checkout" method="post" className="mt-6">
      <input type="hidden" name="plan" value={billing} />
      <button className="btn btn-primary w-full">Join Plus {billing === "yearly" ? "yearly" : "monthly"}</button>
    </form>
  );
}
