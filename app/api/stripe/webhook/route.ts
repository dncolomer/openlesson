import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { upsertPendingCheckoutFromSession } from "@/lib/pending-checkout";
import { isCreditPackSkuId } from "@/lib/credits/constants";

export const runtime = "nodejs";

/**
 * Stripe webhook handler (credits-only).
 * Grants purchased credit packs to signed-in users or records a claimable
 * pending_checkouts row for guest checkouts.
 */
export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return jsonError(400, "Missing signature");
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured");
    return jsonError(500, "Webhook not configured");
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return jsonError(400, "Invalid signature");
  }

  const supabase = createAdminClient();

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.supabase_user_id;
      const priceType = session.metadata?.price_type || "";

      if (!isCreditPackSkuId(priceType)) {
        console.info("Ignoring non-credit-pack Stripe checkout:", session.id, priceType);
        return NextResponse.json({ received: true });
      }

      if (!userId) {
        await upsertPendingCheckoutFromSession(supabase, session, null);
        return NextResponse.json({ received: true });
      }

      const { grantCreditPack, creditStoreFromClient } = await import("@/lib/credits/account");
      await grantCreditPack(
        creditStoreFromClient(supabase),
        userId,
        priceType,
        session.id,
      );
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return jsonError(500, "Webhook processing failed");
  }
}
