/**
 * Public /pricing credit pack cards.
 * Organizations are credits-only; legacy monthly module SKUs were retired.
 */
import {
  CREDIT_PACKS,
  FLOW_SESSION_CREDIT_COST,
  type CreditPackSkuId,
} from "@/lib/credits/constants";

export function formatUsdFromCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export type PublicSkuCard = {
  id: CreditPackSkuId;
  eyebrow: string;
  name: string;
  priceLabel: string;
  cadence: string;
  body: string;
  features: readonly string[];
  cta: string;
  highlighted?: boolean;
};

export const CREDIT_PACK_CARDS: readonly PublicSkuCard[] = CREDIT_PACKS.map((pack) => ({
  id: pack.id,
  eyebrow: pack.eyebrow,
  name: pack.name,
  priceLabel: formatUsdFromCents(pack.priceCents),
  cadence: "one-time",
  body: pack.body,
  features: [
    `${pack.credits} credits`,
    `${FLOW_SESSION_CREDIT_COST} credits per protocol run`,
    "Knowledge verification protocols",
  ],
  cta: pack.cta,
  highlighted: pack.highlighted,
}));

/** Leftover dashboard Usage packs. Public /pricing uses UNIFIED_PRICING_COPY.offers. */
export const PRICING_PAGE_SKUS: readonly PublicSkuCard[] = CREDIT_PACK_CARDS;

export type PricingPageSkuId = CreditPackSkuId;
