/**
 * Public Use cases page: two privacy-friendly YouTube walkthrough embeds
 * (university/education and technical hiring) with plain explanations.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MAIN_NAV_PRODUCT_LINKS, USE_CASES_NAV_LINK } from "@/lib/marketing/nav";
import { ENTERPRISE_SETUP_MAILTO, USE_CASES_PATH } from "@/lib/marketing/paths";
import {
  ASSESSMENT_DECK_VIDEO_HREF,
  ASSESSMENT_DECK_VIDEO_LABEL,
  UNIVERSITY_PITCH_DECK_HREF,
  UNIVERSITY_PITCH_DECK_LABEL,
  USE_CASES,
  USE_CASES_COPY,
  USE_CASES_DIRECTORY,
  getUseCasesCopyText,
} from "@/lib/marketing/use-cases";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("use cases page", () => {
  it("sits in nav after the product button and before pricing", () => {
    expect(USE_CASES_PATH).toBe("/use-cases");
    expect(USE_CASES_NAV_LINK.href).toBe("/use-cases");
    expect(USE_CASES_NAV_LINK.label).toBe("Use cases");
    expect(MAIN_NAV_PRODUCT_LINKS.map((link) => link.label)).toEqual([
      "Knowledge Verification Protocols",
    ]);
    const nav = read("components/LandingNav.tsx");
    expect(nav).toContain("data-nav-products");
    expect(nav).toContain("USE_CASES_NAV_LINK");
    expect(nav).toContain("PRICING_NAV_LINKS");
    const desktop = nav.slice(nav.indexOf('aria-label="Main navigation"'));
    const productsAt = desktop.indexOf("data-nav-products");
    const useCasesAt = desktop.indexOf("USE_CASES_NAV_LINK");
    const pricingAt = desktop.indexOf("PRICING_NAV_LINKS");
    expect(productsAt).toBeGreaterThan(-1);
    expect(useCasesAt).toBeGreaterThan(productsAt);
    expect(pricingAt).toBeGreaterThan(useCasesAt);
  });

  it("embeds both YouTube demos via youtube-nocookie with responsive lazy iframes", () => {
    expect(existsSync(join(ROOT, "app/use-cases/page.tsx"))).toBe(true);
    const page = read("app/use-cases/page.tsx");
    expect(page).toContain("MarketingPageShell");
    expect(page).toContain("MarketingDirectoryHero");
    expect(page).toContain("data-use-cases-page");
    expect(page).toContain("data-use-cases-list");
    expect(page).toContain("data-use-case-video");
    expect(page).toContain("data-console-media");
    expect(page).toContain("aspect-video");
    expect(page).toContain('loading="lazy"');
    expect(page).toContain("USE_CASES_COPY.closeHref");

    expect(USE_CASES).toHaveLength(4);
    expect(USE_CASES.map((item) => item.id)).toEqual([
      "university-education",
      "technical-hiring",
      "ai-tutors",
      "ai-use",
    ]);
    expect(USE_CASES.map((item) => item.videoEmbedUrl)).toEqual([
      "https://www.youtube-nocookie.com/embed/GbkkbBN7wUU",
      "https://www.youtube-nocookie.com/embed/sO3iM_2-FD8",
      "https://www.youtube-nocookie.com/embed/H5OZBeE8EE4",
      "https://www.youtube-nocookie.com/embed/PW8Rf_essC8",
    ]);
    expect(USE_CASES_DIRECTORY.map((item) => item.href)).toEqual([
      "#university-education",
      "#technical-hiring",
      "#ai-tutors",
      "#ai-use",
      "#start",
    ]);
    expect(USE_CASES_COPY.closeCta).toBe("Discuss your use case");
    expect(USE_CASES_COPY.closeHref).toBe(ENTERPRISE_SETUP_MAILTO);
    expect(read("app/sitemap.ts")).toContain("/use-cases");
  });

  it("uses plain copy with no banned words, no openLesson, and no model internals", () => {
    const text = getUseCasesCopyText();
    expect(text).toContain("Uncertain Systems is open source");
    expect(text).toContain("your own stack");
    expect(text).toContain("aggregated metrics and outliers");
    expect(text).not.toMatch(/\b(skill|skills|scoring|score|scores|profiling|profile|profiles|landed|anonymous)\b/i);
    expect(text).not.toMatch(/full privacy/i);
    expect(text).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(/\b(cheat|cheating|proctor|proctoring)\b/i);
    expect(text).not.toMatch(/\u2014/);
    expect(text).not.toMatch(/flowcfg|96-d|genModel|projectedPolicy|channel_vectors|transformer|neural|trained on|training data/i);
  });

  it("links the university pitch deck PDF from the university use case only", () => {
    const university = USE_CASES.find((item) => item.id === "university-education");
    expect(university?.deckHref).toBe(UNIVERSITY_PITCH_DECK_HREF);
    expect(university?.deckLabel).toBe(UNIVERSITY_PITCH_DECK_LABEL);
    expect(UNIVERSITY_PITCH_DECK_HREF).toBe("/docs/university-pitch-deck.pdf");
    expect(UNIVERSITY_PITCH_DECK_LABEL).toBe("see the university deck (PDF)");
    expect(existsSync(join(ROOT, "public/docs/university-pitch-deck.pdf"))).toBe(true);
    expect(existsSync(join(ROOT, "public/docs/university-demo-key-slides.pdf"))).toBe(false);
    expect(USE_CASES.filter((item) => item.deckHref).map((item) => item.id)).toEqual([
      "university-education",
    ]);

    const page = read("app/use-cases/page.tsx");
    expect(page).toContain("item.deckHref");
    expect(page).toContain("item.deckLabel");
    expect(page).not.toContain("item.slidesHref");
    expect(page).not.toContain("item.slidesLabel");
    expect(page).not.toContain("key slides");
    expect(page).toContain('target="_blank"');
    const copy = getUseCasesCopyText();
    expect(copy).toContain(UNIVERSITY_PITCH_DECK_LABEL);
    expect(copy).not.toContain("see the key slides (PDF)");
  });

  it("links The Assessment Deck walkthrough from the university use case only", () => {
    const university = USE_CASES.find((item) => item.id === "university-education");
    expect(university?.walkthroughHref).toBe(ASSESSMENT_DECK_VIDEO_HREF);
    expect(university?.walkthroughLabel).toBe(ASSESSMENT_DECK_VIDEO_LABEL);
    expect(ASSESSMENT_DECK_VIDEO_HREF).toBe("https://youtu.be/Ig4R6XFn79s");
    expect(ASSESSMENT_DECK_VIDEO_LABEL).toBe("watch the walkthrough (video)");
    expect(USE_CASES.filter((item) => item.walkthroughHref).map((item) => item.id)).toEqual([
      "university-education",
    ]);
    expect(USE_CASES.map((item) => item.videoId)).toEqual([
      "GbkkbBN7wUU",
      "sO3iM_2-FD8",
      "H5OZBeE8EE4",
      "PW8Rf_essC8",
    ]);
    expect(USE_CASES.map((item) => item.videoEmbedUrl)).toEqual([
      "https://www.youtube-nocookie.com/embed/GbkkbBN7wUU",
      "https://www.youtube-nocookie.com/embed/sO3iM_2-FD8",
      "https://www.youtube-nocookie.com/embed/H5OZBeE8EE4",
      "https://www.youtube-nocookie.com/embed/PW8Rf_essC8",
    ]);

    const page = read("app/use-cases/page.tsx");
    expect(page).toContain("item.walkthroughHref");
    expect(page).toContain("item.walkthroughLabel");
    const copy = getUseCasesCopyText();
    expect(copy).toContain(ASSESSMENT_DECK_VIDEO_LABEL);
    expect(copy).toContain(UNIVERSITY_PITCH_DECK_LABEL);
  });
});
