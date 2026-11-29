/**
 * Public /pricing is open source / self-host / embeddings / hosted platform.
 * No credit packs, no Stripe checkout, no signup CTA.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { UNIFIED_PRICING_COPY } from "@/lib/pricing/unified-copy";
import { ENTERPRISE_SETUP_MAILTO, GITHUB_REPO_HREF } from "@/lib/marketing/paths";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("pricing page copy", () => {
  it("tells open source, self-host, embeddings, and hosted platform", () => {
    expect(UNIFIED_PRICING_COPY.offers.map((offer) => offer.id)).toEqual([
      "open-source",
      "self-host",
      "embeddings",
      "hosted",
    ]);
    expect(UNIFIED_PRICING_COPY.lead).toContain("Embeddable Knowledge Verification Protocols");
    expect(UNIFIED_PRICING_COPY.lead).toContain("platform fee");
    expect(UNIFIED_PRICING_COPY.note).toContain("no credit packs");
    expect(UNIFIED_PRICING_COPY.githubHref).toBe(GITHUB_REPO_HREF);
    expect(UNIFIED_PRICING_COPY.custom.mailto).toBe(ENTERPRISE_SETUP_MAILTO);
  });

  it("renders GitHub and mailto CTAs without checkout or register", () => {
    const page = read("app/pricing/page.tsx");
    expect(page).toContain("UNIFIED_PRICING_COPY.title");
    expect(page).toContain("UNIFIED_PRICING_COPY.offers");
    expect(page).not.toContain("usePricingCheckout");
    expect(page).not.toContain("PRICING_PAGE_SKUS");
    expect(page).not.toContain("/register");
    expect(page).not.toContain("checkout-");
    expect(page).toContain("pricing-github-link");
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
