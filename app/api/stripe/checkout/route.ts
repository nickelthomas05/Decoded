import { NextResponse } from "next/server";
import { getViewer } from "@/lib/data";
import { isBilling } from "@/lib/plans";
import { siteUrl } from "@/lib/site";
import { ensureCustomer, getStripe, plusPriceId } from "@/lib/stripe";

export async function POST(req: Request) {
  const site = siteUrl(req);
  const viewer = await getViewer();
  if (!viewer.user) return NextResponse.redirect(`${site}/login?next=/pricing`, 303);

  // Existing members manage billing in the Customer Portal instead of opening a second subscription.
  if (viewer.subscription) return NextResponse.redirect(`${site}/api/stripe/portal`, 303);
  if (viewer.plus) return NextResponse.redirect(`${site}/me`, 303); // complimentary Plus: nothing to buy

  // Which step failed is shown on the pricing page (no secrets), so setup problems are easy to spot.
  let step = "customer";
  try {
    const customer = await ensureCustomer(viewer.user.id, viewer.user.email);
    step = "price";
    const form = await req.formData().catch(() => null);
    const plan = form?.get("plan");
    const price = await plusPriceId(isBilling(plan) ? plan : "monthly");
    step = "session";
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: viewer.user.id,
      line_items: [{ price, quantity: 1 }],
      success_url: `${site}/me?checkout=success`,
      cancel_url: `${site}/pricing?checkout=canceled`,
      allow_promotion_codes: true,
    });
    return NextResponse.redirect(session.url!, 303);
  } catch (err) {
    console.error(`[stripe] checkout failed at ${step}`, err);
    const reason = err instanceof Error ? err.message.split(":")[0].slice(0, 80) : "unknown";
    return NextResponse.redirect(`${site}/pricing?error=checkout&step=${step}&reason=${encodeURIComponent(reason)}`, 303);
  }
}
