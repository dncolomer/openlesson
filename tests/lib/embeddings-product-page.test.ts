/**
 * Public /embeddings product page (Proof-of-Work Embeddings API):
 * linked from nav, footer, pricing, and sitemap; plain voice; no model internals,
 * no forbidden words, no dollar prices.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EMBEDDINGS_PRODUCT_COPY } from "@/lib/marketing/embeddings-product";
import { TOP_LINKS } from "@/lib/marketing/nav";
import { EMBEDDINGS_API_PATH, HARNESS_PRICING_PATH } from "@/lib/marketing/paths";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function allEmbeddingsText(): string {
  return [
    EMBEDDINGS_PRODUCT_COPY.eyebrow,
    EMBEDDINGS_PRODUCT_COPY.title,
    EMBEDDINGS_PRODUCT_COPY.lead,
    EMBEDDINGS_PRODUCT_COPY.body,
    EMBEDDINGS_PRODUCT_COPY.primaryCta,
    EMBEDDINGS_PRODUCT_COPY.secondaryCta,
    EMBEDDINGS_PRODUCT_COPY.whatItDoes.title,
    EMBEDDINGS_PRODUCT_COPY.whatItDoes.p1,
    EMBEDDINGS_PRODUCT_COPY.whatItDoes.p2,
    EMBEDDINGS_PRODUCT_COPY.useCases.title,
    ...EMBEDDINGS_PRODUCT_COPY.useCases.items.flatMap((i) => [i.title, i.body]),
    EMBEDDINGS_PRODUCT_COPY.customProtocols.eyebrow,
    EMBEDDINGS_PRODUCT_COPY.customProtocols.title,
    EMBEDDINGS_PRODUCT_COPY.customProtocols.body,
    EMBEDDINGS_PRODUCT_COPY.customProtocols.cta,
    EMBEDDINGS_PRODUCT_COPY.integration.title,
    EMBEDDINGS_PRODUCT_COPY.integration.body,
    EMBEDDINGS_PRODUCT_COPY.integration.caption,
    EMBEDDINGS_PRODUCT_COPY.privacy.title,
    EMBEDDINGS_PRODUCT_COPY.privacy.body,
    EMBEDDINGS_PRODUCT_COPY.pricing.title,
    EMBEDDINGS_PRODUCT_COPY.pricing.body,
    EMBEDDINGS_PRODUCT_COPY.learnerSimulation.tag,
    EMBEDDINGS_PRODUCT_COPY.learnerSimulation.heading,
    EMBEDDINGS_PRODUCT_COPY.learnerSimulation.subheading,
    EMBEDDINGS_PRODUCT_COPY.learnerSimulation.body,
    EMBEDDINGS_PRODUCT_COPY.learnerSimulation.listTitle,
    ...EMBEDDINGS_PRODUCT_COPY.learnerSimulation.items,
    EMBEDDINGS_PRODUCT_COPY.learnerSimulation.cta,
  ].join(" ");
}

describe("Proof-of-Work Embeddings API page (/embeddings)", () => {
  it("ships route and links it from nav, footer, pricing, and sitemap", () => {
    expect(existsSync(join(ROOT, "app/embeddings/page.tsx"))).toBe(true);
    expect(TOP_LINKS.some((link) => link.href === EMBEDDINGS_API_PATH)).toBe(true);
    expect(read("components/Footer.tsx")).toContain("EMBEDDINGS_API_PATH");
    expect(read("app/pricing/page.tsx")).toContain("UNIFIED_PRICING_COPY.embeddingsHref");
    expect(read("app/sitemap.ts")).toContain("/embeddings");
    expect(EMBEDDINGS_PRODUCT_COPY.secondaryHref).toBe(HARNESS_PRICING_PATH);
    expect(EMBEDDINGS_PRODUCT_COPY.pricing.pricingHref).toBe(HARNESS_PRICING_PATH);
  });

  it("uses plain copy with no forbidden words and no model internals", () => {
    const text = allEmbeddingsText();
    expect(text).toContain("€0.50–1 per active learner per month");
    expect(text).toContain("sent hashed");
    expect(text).toContain("deploy the embeddings model on-prem too, so no data leaves your stack at all.");
    expect(text).toContain("On-prem deployment of the embeddings model is also available for institutions; talk to us for pricing.");
    expect(text).toContain("request a key for current rates");
    expect(text).not.toMatch(/\$\d/);
    expect(text).not.toMatch(/openlesson/i);
    expect(read("app/embeddings/page.tsx")).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(/\b(scoring|score|scores|profiling|profile|profiles|anonymous)\b/i);
    expect(text).not.toMatch(/full privacy/i);
    expect(text).not.toMatch(/\b(unlock|seamless|empower|revolutionize|leverage|landed)\b/i);
    expect(text).not.toMatch(/\b(cheat|cheating|proctor|proctoring)\b/i);
    expect(text).not.toContain("—");
    expect(text).toContain("proof-of-work embeddings");
    expect(text).not.toContain("v3 proof-of-work embeddings");
    expect(text).toContain("Reference Proximity (distance to the reference embeddings and uncertainty reduction)");
    expect(text).toContain("Mental Model Maturity");
    expect(text).toContain("Skills");
    expect(text).toContain("AI use");
    expect(text).not.toMatch(/skills embeddings model|AI-use embeddings model/i);
    // Hard rule: never disclose model architecture, training data, or internal identifiers.
    expect(text).not.toMatch(/flowcfg|96-d|genModel|projectedPolicy|channel_vectors|transformer|neural|trained on|training data/i);
  });

  it("presents Learner Simulation as early access next to the embeddings API, with planned endpoints only", () => {
    const sim = EMBEDDINGS_PRODUCT_COPY.learnerSimulation;
    expect(sim.tag).toBe("Early access");
    expect(sim.heading).toBe("Learner Simulation");
    expect(sim.subheading).toBe("Test a problem before a real learner sees it.");
    expect(sim.cta).toBe("We're opening this as an API. Request early access.");
    expect(sim.ctaHref).toContain("mailto:");
    expect(sim.ctaHref).toContain(encodeURIComponent("Learner Simulation early access"));
    expect(sim.items).toHaveLength(5);
    expect(sim.listTitle).toContain("planned");

    const sectionText = [sim.tag, sim.heading, sim.subheading, sim.body, sim.listTitle, ...sim.items, sim.cta].join("\n");
    expect(sectionText).not.toMatch(/\b(available|validated|realistic)\b/i);
    expect(sectionText).not.toMatch(/\b(scoring|score|scores|profiling|profile|profiles|landed|anonymous)\b/i);
    expect(sectionText).not.toMatch(/full privacy/i);
    expect(sectionText).not.toMatch(/openlesson/i);

    const page = read("app/embeddings/page.tsx");
    expect(page).toContain('id="learner-simulation"');
    expect(page).toContain("data-learner-simulation");
    expect(page).toContain("EMBEDDINGS_PRODUCT_COPY.learnerSimulation");
    expect(page).toContain("learner-simulation-early-access-cta");
  });

  it("presents custom protocols after use cases, with a mailto CTA and a stable anchor", () => {
    const custom = EMBEDDINGS_PRODUCT_COPY.customProtocols;
    expect(custom.id).toBe("custom-protocols");
    expect(custom.title).toBe("Custom protocols and proof-of-work models");
    expect(custom.body).toContain("robotics");
    expect(custom.body).toContain("physical sensors");
    expect(custom.cta).toBe("Get in touch");
    expect(custom.ctaHref).toContain("mailto:");
    expect(custom.ctaHref).toContain(encodeURIComponent("Custom protocols"));

    const sectionText = [custom.eyebrow, custom.title, custom.body, custom.cta].join("\n");
    expect(sectionText).toContain("Uncertain Systems");
    expect(sectionText).not.toMatch(/\b(scoring|score|scores|profiling|profile|profiles|landed|anonymous)\b/i);
    expect(sectionText).not.toMatch(/full privacy/i);
    expect(sectionText).not.toMatch(/openlesson/i);
    expect(sectionText).not.toMatch(/\b(cheat|cheating|proctor|proctoring)\b/i);
    expect(sectionText).not.toContain("—");
    expect(sectionText).not.toMatch(/flowcfg|96-d|genModel|projectedPolicy|channel_vectors|transformer|neural|trained on|training data/i);

    const page = read("app/embeddings/page.tsx");
    expect(page).toContain('id="custom-protocols"');
    expect(page).toContain("data-custom-protocols");
    expect(page).toContain("EMBEDDINGS_PRODUCT_COPY.customProtocols");
    expect(page).toContain("custom-protocols-cta");
    expect(page.indexOf('id="custom-protocols"')).toBeGreaterThan(page.indexOf('id="use-cases"'));
    expect(page.indexOf('id="custom-protocols"')).toBeLessThan(page.indexOf('id="learner-simulation"'));
  });
});
