/**
 * Public /pricing: on-prem open source default, usage-based Proof-of-Work
 * Embeddings API, managed hosting with pass-through xAI cost, and setup.
 * No credits, no Stripe checkout, no signup CTA, no dollar prices.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { UNIFIED_PRICING_COPY } from "@/lib/pricing/unified-copy";
import {
  EMBEDDINGS_API_PATH,
  ENTERPRISE_SETUP_MAILTO,
  GITHUB_REPO_HREF,
} from "@/lib/marketing/paths";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function allPricingText(): string {
  return [
    UNIFIED_PRICING_COPY.title,
    UNIFIED_PRICING_COPY.lead,
    UNIFIED_PRICING_COPY.note,
    ...UNIFIED_PRICING_COPY.offers.flatMap((o) => [o.name, o.priceLabel, o.cadence, o.body, o.cta]),
    UNIFIED_PRICING_COPY.custom.name,
    UNIFIED_PRICING_COPY.custom.priceLabel,
    UNIFIED_PRICING_COPY.custom.cadence,
    UNIFIED_PRICING_COPY.custom.body,
    UNIFIED_PRICING_COPY.custom.cta,
  ].join(" ");
}

describe("pricing page copy", () => {
  it("reflects on-prem default, institution + developer embeddings API, hosted pass-through, and setup", () => {
    expect(UNIFIED_PRICING_COPY.offers.map((offer) => offer.id)).toEqual([
      "self-host",
      "embeddings",
      "embeddings-developers",
      "hosted",
    ]);
    expect(UNIFIED_PRICING_COPY.lead).toMatch(/open source/i);
    expect(UNIFIED_PRICING_COPY.lead).toContain("sent hashed");
    expect(UNIFIED_PRICING_COPY.lead).not.toMatch(/full privacy/i);
    expect(UNIFIED_PRICING_COPY.lead).toContain("deploy the embeddings model on-prem");
    expect(UNIFIED_PRICING_COPY.embeddingsHref).toBe(EMBEDDINGS_API_PATH);
    expect(UNIFIED_PRICING_COPY.githubHref).toBe(GITHUB_REPO_HREF);
    expect(UNIFIED_PRICING_COPY.custom.mailto).toBe(ENTERPRISE_SETUP_MAILTO);

    const text = allPricingText();
    expect(text).toContain("€300/month");
    expect(text).toContain("€1,000–2,000/month");
    expect(text).toContain("€0.50–1 per active learner");
    expect(text).toContain("On-prem deployment of the embeddings model is also available; talk to us for pricing.");
    expect(text).toMatch(/request a key for current rates/i);
    expect(text).not.toMatch(/\$\d/);
    expect(text).not.toMatch(/openlesson/i);
    expect(read("app/pricing/layout.tsx")).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(/\b(skill|skills|scoring|score|scores|profiling|profile|profiles|anonymous)\b/i);
    expect(text).not.toMatch(/full privacy/i);
    expect(text).not.toMatch(/\b(unlock|seamless|empower|revolutionize|leverage|landed)\b/i);
    expect(text).not.toMatch(/\b(cheat|cheating|proctor|proctoring)\b/i);
  });

  it("renders GitHub, embeddings page, and mailto CTAs without checkout or register", () => {
    const page = read("app/pricing/page.tsx");
    expect(page).toContain("UNIFIED_PRICING_COPY.title");
    expect(page).toContain("UNIFIED_PRICING_COPY.offers");
    expect(page).toContain("pricing-github-link");
    expect(page).toContain("pricing-embeddings-link");
    expect(page).not.toContain("usePricingCheckout");
    expect(page).not.toContain("PRICING_PAGE_SKUS");
    expect(page).not.toContain("/register");
    expect(page).not.toContain("checkout-");

    const nav = read("components/LandingNav.tsx");
    expect(nav).not.toContain("/login");
    expect(nav).not.toContain("/dashboard");
    expect(nav).toContain("EMBED_US_PATH");
    expect(nav).toContain("EMBED_US_NAV_LABEL");
    expect(nav).not.toContain("ENTERPRISE_SETUP_MAILTO");
    expect(nav).not.toContain("Contact");
    const legalNav = read("components/Navbar.tsx");
    expect(legalNav).not.toContain("/login");
    expect(legalNav).not.toContain("/dashboard");
    expect(legalNav).not.toContain("signOut");
    expect(legalNav).toContain("ENTERPRISE_SETUP_MAILTO");
  });
});
