// One-time (safe to re-run) Stripe setup for Decoded Plus: product, monthly + yearly prices, Customer Portal config.
// Usage: npm run stripe:setup
import Stripe from "stripe";
import { PLUS, PLUS_FEATURES, PLUS_PRICES } from "../lib/plans";

const key = process.env.FNT_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("Set STRIPE_SECRET_KEY in .env.local first");
if (/^(sk|rk)_live/.test(key)) throw new Error("Refusing to run setup against a live-mode key");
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
    business_profile: { headline: "Manage your Decoded Plus membership" },
    features,
    metadata: { app: "decoded" },
  });
  console.log(`+ Customer Portal config ${created.id} created`);
  return created.id;
}

async function main() {
  const plus = await ensurePrices();
  const portalId = await ensurePortal(plus);
  console.log(`\nAdd to .env.local: STRIPE_PORTAL_CONFIGURATION_ID=${portalId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
