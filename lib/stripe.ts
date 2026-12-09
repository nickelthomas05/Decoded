import "server-only";
import Stripe from "stripe";
import { env } from "./env";
import { PLUS_PRICES, type Billing } from "./plans";
import { createAdminClient } from "./supabase/server";

let client: Stripe | null = null;

/** Shared Stripe client (pinned to the SDK's API version). */
export function getStripe(): Stripe {
  const key = env.stripeSecretKey;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key, { appInfo: { name: "Decoded" } });
  return client;
}

export const stripeConfigured = () => Boolean(env.stripeSecretKey);
export const stripeTestMode = () => /^(sk|rk)_test/.test(env.stripeSecretKey ?? "");

export async function plusPriceId(billing: Billing = "monthly"): Promise<string> {
  const { lookupKey } = PLUS_PRICES[billing];
  const prices = await getStripe().prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  const price = prices.data[0];
  if (!price) throw new Error(`No active Stripe price with lookup_key ${lookupKey}. Run npm run stripe:setup`);
  return price.id;
}

/** The Stripe Customer for a Supabase user, created and linked on first use. */
export async function ensureCustomer(userId: string, email: string | null): Promise<string> {
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for billing");
  const { data: profile } = await admin.from("profiles").select("stripe_customer_id").eq("id", userId).single();
  if (profile?.stripe_customer_id) return profile.stripe_customer_id;

  const customer = await getStripe().customers.create(
    { email: email ?? undefined, metadata: { supabase_user_id: userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  await admin.from("profiles").update({ stripe_customer_id: customer.id }).eq("id", userId);
  return customer.id;
}

/** Mirror a Stripe Subscription into the `subscriptions` table. */
export async function syncSubscription(sub: Stripe.Subscription): Promise<void> {
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for billing");
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  // Map Stripe Customer → app user through our own profiles table; customer metadata is only a fallback.
  const { data: profile } = await admin.from("profiles").select("id").eq("stripe_customer_id", customerId).maybeSingle();
  let userId = profile?.id as string | undefined;
  if (!userId) {
    const customer = await getStripe().customers.retrieve(customerId);
    userId = customer.deleted ? undefined : customer.metadata?.supabase_user_id;
    if (userId) await admin.from("profiles").update({ stripe_customer_id: customerId }).eq("id", userId);
  }
  if (!userId) throw new Error(`No app user for Stripe customer ${customerId}`);

  const item = sub.items.data[0];
  const known = Object.values(PLUS_PRICES).map((p) => p.lookupKey);
  if (!item?.price.lookup_key || !known.includes(item.price.lookup_key)) throw new Error(`Unknown price ${item?.price.id} on ${sub.id}`);

  const { error } = await admin.from("subscriptions").upsert({
    id: sub.id,
    user_id: userId,
    stripe_customer_id: customerId,
    status: sub.status,
    price_id: item.price.id,
    current_period_end: item.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Failed to save subscription ${sub.id}: ${error.message}`);
}
