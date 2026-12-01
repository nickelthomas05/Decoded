// One-time (safe to re-run) Stripe setup for Decoded Plus: product, monthly price, Customer Portal config.
// Usage: npm run stripe:setup
import Stripe from "stripe";
import { PLUS, PLUS_FEATURES } from "../lib/plans";

const key = process.env.FNT_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("Set STRIPE_SECRET_KEY in .env.local first");
if (/^(sk|rk)_live/.test(key)) throw new Error("Refusing to run setup against a live-mode key");
const stripe = new Stripe(key);

async function ensurePrice() {
  const existing = await stripe.prices.list({ lookup_keys: [PLUS.lookupKey], expand: ["data.product"], limit: 1 });
  if (existing.data[0]) {
    console.log(`✓ ${PLUS.name}: ${existing.data[0].id} already exists`);
    return;
  }
  const product = await stripe.products.create({
    name: PLUS.name,
    description: PLUS_FEATURES.slice(1).join(" · "),
    metadata: { app: "decoded" },
  });
  const price = await stripe.prices.create({
    product: product.id,
    currency: "usd",
    unit_amount: PLUS.priceCents,
    recurring: { interval: PLUS.interval },
    lookup_key: PLUS.lookupKey,
    metadata: { app: "decoded" },
  });
  console.log(`+ ${PLUS.name}: created ${price.id} on ${product.id}`);
}

async function ensurePortal() {
  const features: Stripe.BillingPortal.ConfigurationCreateParams.Features = {
    customer_update: { enabled: true, allowed_updates: ["email"] },
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: "at_period_end" },
  };
  const configs = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const ours = configs.data.find((c) => c.metadata?.app === "decoded");
  if (ours) {
    await stripe.billingPortal.configurations.update(ours.id, { features });
    console.log(`✓ Customer Portal config ${ours.id} updated`);
    return ours.id;
  }
  const created = await stripe.billingPortal.configurations.create({
    business_profile: { headline: "Manage your Decoded Plus membership" },
    features,
    metadata: { app: "decoded" },
  });
  console.log(`+ Customer Portal config ${created.id} created`);
  return created.id;
}

async function main() {
  await ensurePrice();
  const portalId = await ensurePortal();
  console.log(`\nAdd to .env.local: STRIPE_PORTAL_CONFIGURATION_ID=${portalId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
