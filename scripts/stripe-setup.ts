// One-time (safe to re-run) Stripe setup for Decoded Plus: product, monthly + yearly prices, Customer Portal config.
// Usage: npm run stripe:setup        (test mode, reads .env.local)
//        npm run stripe:setup:live   (live mode, reads .env.stripe-live.local; also creates the production webhook)
import { appendFileSync, readFileSync } from "node:fs";
import Stripe from "stripe";
import { PLUS, PLUS_FEATURES, PLUS_PRICES } from "../lib/plans";

const key = process.env.FNT_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("Set STRIPE_SECRET_KEY in .env.local first");
const LIVE = process.argv.includes("--live");
const isLiveKey = /^(sk|rk)_live/.test(key);
if (isLiveKey && !LIVE) throw new Error("That's a live key. Use npm run stripe:setup:live for live mode.");
if (LIVE && !isLiveKey) throw new Error("--live needs a live secret key (sk_live_...) in .env.stripe-live.local");
const SITE = "https://decoded-phi.vercel.app";
const LIVE_FILE = ".env.stripe-live.local";
const WEBHOOK_EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
];
const stripe = new Stripe(key);

/** Makes sure the Plus product and both prices exist. Returns the product and price ids. */
async function ensurePrices(): Promise<{ product: string; prices: string[] }> {
  let product: string | undefined;
  const ids: string[] = [];
  for (const [billing, plan] of Object.entries(PLUS_PRICES)) {
    const existing = await stripe.prices.list({ lookup_keys: [plan.lookupKey], limit: 1 });
    const found = existing.data[0];
    if (found) {
      product ??= typeof found.product === "string" ? found.product : found.product.id;
      ids.push(found.id);
      console.log(`✓ ${PLUS.name} (${billing}): ${found.id} already exists`);
      continue;
    }
    product ??= (
      await stripe.products.create({ name: PLUS.name, description: PLUS_FEATURES.slice(1).join(" · "), metadata: { app: "decoded" } })
    ).id;
    const price = await stripe.prices.create({
      product,
      currency: "usd",
      unit_amount: plan.priceCents,
      recurring: { interval: plan.interval },
      lookup_key: plan.lookupKey,
      metadata: { app: "decoded" },
    });
    ids.push(price.id);
    console.log(`+ ${PLUS.name} (${billing}): created ${price.id} on ${product}`);
  }
  return { product: product!, prices: ids };
}

async function ensurePortal(plus: { product: string; prices: string[] }) {
  const features: Stripe.BillingPortal.ConfigurationCreateParams.Features = {
    customer_update: { enabled: true, allowed_updates: ["email"] },
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: "at_period_end" },
    // Members can switch between monthly and yearly; Stripe credits the unused time.
    subscription_update: {
      enabled: true,
      default_allowed_updates: ["price"],
      proration_behavior: "create_prorations",
      products: [{ product: plus.product, prices: plus.prices }],
    },
  };
  const configs = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const ours = configs.data.find((c) => c.metadata?.app === "decoded");
  if (ours) {
    await stripe.billingPortal.configurations.update(ours.id, { features });
    console.log(`✓ Customer Portal config ${ours.id} updated`);
    return ours.id;
  }
  const created = await stripe.billingPortal.configurations.create({
    business_profile: { headline: "Manage your Decoded Plus membership", privacy_policy_url: `${SITE}/privacy`, terms_of_service_url: `${SITE}/terms` },
    features,
    metadata: { app: "decoded" },
  });
  console.log(`+ Customer Portal config ${created.id} created`);
  return created.id;
}

/** Live only: the production webhook. Its signing secret is saved to the local file, never printed. */
async function ensureWebhook() {
  const url = `${SITE}/api/stripe/webhook`;
  const existing = (await stripe.webhookEndpoints.list({ limit: 100 })).data.find((w) => w.url === url);
  if (existing) {
    await stripe.webhookEndpoints.update(existing.id, { enabled_events: WEBHOOK_EVENTS });
    const saved = readFileSync(LIVE_FILE, "utf8").includes("STRIPE_WEBHOOK_SECRET=");
    console.log(`✓ Webhook ${existing.id} already exists${saved ? "" : " (its secret isn't in your file: delete the webhook in Stripe, then run this again)"}`);
    return;
  }
  const created = await stripe.webhookEndpoints.create({ url, enabled_events: WEBHOOK_EVENTS, description: "Decoded production" });
  appendFileSync(LIVE_FILE, `\nSTRIPE_WEBHOOK_SECRET=${created.secret}\n`);
  console.log(`+ Webhook ${created.id} created for ${url}; its secret was saved to ${LIVE_FILE}`);
}

async function main() {
  console.log(LIVE ? "LIVE mode: creating real products in your Stripe account.\n" : "Test mode.\n");
  const plus = await ensurePrices();
  const portalId = await ensurePortal(plus);
  if (LIVE) {
    await ensureWebhook();
    if (!readFileSync(LIVE_FILE, "utf8").includes("STRIPE_PORTAL_CONFIGURATION_ID=")) appendFileSync(LIVE_FILE, `STRIPE_PORTAL_CONFIGURATION_ID=${portalId}\n`);
    console.log(`\nDone. ${LIVE_FILE} now holds the three values Vercel needs.`);
  } else {
    console.log(`\nAdd to .env.local: STRIPE_PORTAL_CONFIGURATION_ID=${portalId}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
