import {
  ACADEMY_K_HREF,
  EMBEDDINGS_API_PATH,
  HARNESS_PRICING_PATH,
  KNOWLEDGE_VERIFICATION_PATH,
  USE_CASES_PATH,
} from "@/lib/marketing/paths";

export const PLATFORM_NAV_LABEL = "Explore the Protocol" as const;
export const EMBED_US_NAV_LABEL = "Embed us" as const;

export const MAIN_NAV_PRODUCT_LINKS = [
  { href: KNOWLEDGE_VERIFICATION_PATH, label: "Knowledge Verification Protocols" },
] as const;

export const USE_CASES_NAV_LINK = {
  href: USE_CASES_PATH,
  label: "Use cases",
} as const;

export const PRICING_NAV_LINKS = [
  { href: HARNESS_PRICING_PATH, label: "Pricing" },
] as const;

/** Community dropdown. */
export const COMMUNITY_LINKS = [
  { href: "/community-events", label: "Community Events" },
  { href: ACADEMY_K_HREF, label: "Academy-k" },
] as const;

export const COMMUNITY_NAV_LABEL = "Projects" as const;

export const TOP_LINKS = [
  { href: EMBEDDINGS_API_PATH, label: "Embeddings API" },
  { href: "/science", label: "Science" },
] as const;
