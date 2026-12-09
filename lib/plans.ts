/** Decoded has two tiers: the free daily briefing and Decoded Plus. */
export const PLUS = {
  name: "Decoded Plus",
  /** Monthly price, shown in small "See Plus" prompts. */
  priceCents: 499,
};

export type Billing = "monthly" | "yearly";

/** Both ways to pay for Plus. Stripe Price lookup_keys are created by `npm run stripe:setup`. */
export const PLUS_PRICES: Record<Billing, { priceCents: number; interval: "month" | "year"; lookupKey: string }> = {
  monthly: { priceCents: 499, interval: "month", lookupKey: "decoded_plus_monthly" },
  yearly: { priceCents: 4999, interval: "year", lookupKey: "decoded_plus_yearly" },
};

export const isBilling = (v: unknown): v is Billing => v === "monthly" || v === "yearly";

/** What a yearly member saves compared with paying monthly for 12 months. */
export function yearlySavings() {
  const twelve = PLUS_PRICES.monthly.priceCents * 12;
  const cents = twelve - PLUS_PRICES.yearly.priceCents;
  return { cents, percent: Math.round((cents / twelve) * 100), perMonthCents: Math.round(PLUS_PRICES.yearly.priceCents / 12) };
}

export const FREE_FEATURES = [
  "Today's briefing, updated through the day",
  "The last 7 days of briefings",
  "Simple version of every story",
  "Tap-to-explain terms",
  "Daily quiz and streaks",
  "The 25 newest glossary terms",
];

export const PLUS_FEATURES = [
  "Everything in Free",
  "Detailed version of every story",
  "The full archive, beyond the last 7 days",
  "The whole glossary, with search",
  "Weekly recap quiz",
];

/** Feed days free readers can open: the latest day and the 6 before it. Must match the stories RLS policy. */
export const FREE_ARCHIVE_DAYS = 7;

/** How many glossary terms free readers see. */
export const FREE_GLOSSARY_LIMIT = 25;

export const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;
