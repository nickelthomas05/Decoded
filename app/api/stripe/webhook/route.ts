import type Stripe from "stripe";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getStripe, syncSubscription } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const idOf = (ref: string | { id: string } | null | undefined) => (typeof ref === "string" ? ref : (ref?.id ?? null));

export async function POST(req: Request) {
  const secret = env.stripeWebhookSecret;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch (err) {
    return NextResponse.json({ error: `Invalid signature: ${(err as Error).message}` }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Supabase service role not configured" }, { status: 500 });

  // Stripe retries deliveries, so skip events already processed.
  const { data: seen } = await admin.from("billing_events").select("id").eq("id", event.id).maybeSingle();
  if (seen) return NextResponse.json({ received: true, duplicate: true });

  let subscriptionId: string | null = null;
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        subscriptionId = idOf(session.subscription);
        if (session.mode === "subscription" && subscriptionId && session.payment_status !== "unpaid") {
          await syncSubscription(await stripe.subscriptions.retrieve(subscriptionId));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        subscriptionId = event.data.object.id;
        // Re-fetch so out-of-order deliveries always store the latest state.
        await syncSubscription(await stripe.subscriptions.retrieve(subscriptionId));
        break;
      }
      case "invoice.paid":
      case "invoice.payment_failed": {
        // Renewals and failed charges move the subscription between active / past_due / unpaid.
        subscriptionId = idOf(event.data.object.parent?.subscription_details?.subscription);
        if (subscriptionId) await syncSubscription(await stripe.subscriptions.retrieve(subscriptionId));
        break;
      }
      default:
        return NextResponse.json({ received: true, ignored: event.type });
    }
  } catch (err) {
    console.error(`[stripe] Failed to handle ${event.type} ${event.id}:`, err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 }); // Stripe will retry
  }

  await admin.from("billing_events").insert({
    id: event.id,
    type: event.type,
    subscription_id: subscriptionId,
    payload: event.data.object as unknown as Record<string, unknown>,
  });
  return NextResponse.json({ received: true });
}
