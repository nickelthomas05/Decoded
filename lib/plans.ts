/** Decoded has two tiers: the free daily briefing and Decoded Plus. */
export const PLUS = {
  name: "Decoded Plus",
  priceCents: 499,
  interval: "month" as const,
  /** Stripe Price lookup_key, created by `npm run stripe:setup`. */
  lookupKey: "decoded_plus_monthly",
};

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
