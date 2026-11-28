import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/client";
import { createClient } from "@/lib/supabase/server";
import { creditPackCheckoutPriceData } from "@/lib/pricing/harness-checkout";
import { isCreditPackSkuId, type CreditPackSkuId } from "@/lib/credits/constants";
import { getAppOrigin } from "@/lib/app-url";

export const runtime = "nodejs";

const createCheckoutBodySchema = z.object({
  priceType: z
    .string()
    .refine((v): v is CreditPackSkuId => isCreditPackSkuId(v), {
      message: "Invalid credit pack SKU",
    }),
});

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const parsedBody = await parseJsonBody(request, createCheckoutBodySchema, {
      fallbackMessage: "Invalid credit pack SKU",
    });
    if (!parsedBody.ok) {
      return parsedBody.response;
    }
    const priceTypeResolved = parsedBody.data.priceType;
    const isGuestCheckout = !user;

    const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = {
      price_data: creditPackCheckoutPriceData(priceTypeResolved),
      quantity: 1,
    };

    const origin = request.headers.get("origin") || getAppOrigin(request);

    let customerId: string | undefined;
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("stripe_customer_id")
        .eq("id", user.id)
        .single();

      customerId = profile?.stripe_customer_id ?? undefined;

      if (customerId) {
        try {
          await stripe.customers.retrieve(customerId);
        } catch {
          customerId = undefined;
        }
      }

      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: { supabase_user_id: user.id },
        });
        customerId = customer.id;
        await supabase.from("profiles").update({ stripe_customer_id: customerId }).eq("id", user.id);
      }
    }

    const metadata: Record<string, string> = {
      price_type: priceTypeResolved,
      quantity: "1",
      ...(user ? { supabase_user_id: user.id } : {}),
    };

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: "payment",
      line_items: [lineItem],
      success_url: isGuestCheckout
        ? `${origin}/register?session_id={CHECKOUT_SESSION_ID}`
        : `${origin}/pricing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/pricing?canceled=true`,
      metadata,
      ...(customerId ? { customer: customerId } : { customer_creation: "always" }),
    };

    const session = await stripe.checkout.sessions.create(sessionParams);
    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return jsonError(500, "Failed to create checkout session");
  }
}
