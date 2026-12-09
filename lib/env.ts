// FNT_* names win over the standard ones, because hosting integrations
// (e.g. Vercel's Supabase marketplace app) can silently replace
// NEXT_PUBLIC_SUPABASE_* with keys for a different project.
export const env = {
  supabaseUrl: process.env.FNT_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.FNT_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  supabaseServiceKey: process.env.FNT_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  finnhubKey: process.env.FINNHUB_API_KEY,
  /** Optional second news source. Leave unset to use Finnhub alone. */
  marketauxToken: process.env.MARKETAUX_API_TOKEN,
  stripeSecretKey: process.env.FNT_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.FNT_STRIPE_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET,
};
