/**
 * Public Use cases page: a browsable gallery of privacy-friendly YouTube
 * walkthroughs, with a lightweight player that lazy-loads youtube-nocookie embeds.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MAIN_NAV_PRODUCT_LINKS, USE_CASES_NAV_LINK } from "@/lib/marketing/nav";
import { EMBEDDINGS_API_PATH, ENTERPRISE_SETUP_MAILTO, USE_CASES_PATH } from "@/lib/marketing/paths";
import {
  ASSESSMENT_DECK_VIDEO_EMBED_URL,
  ASSESSMENT_DECK_VIDEO_HREF,
  ASSESSMENT_DECK_VIDEO_ID,
  LEARNER_SIMULATION_HREF,
  USE_CASES,
  USE_CASES_COPY,
  USE_CASES_DIRECTORY,
  getUseCasesCopyText,
  youtubeThumbnailUrl,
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

  it("renders a browsable gallery of youtube-nocookie walkthroughs with stable anchors", () => {
    expect(existsSync(join(ROOT, "app/use-cases/page.tsx"))).toBe(true);
    expect(existsSync(join(ROOT, "components/marketing/UseCasesGallery.tsx"))).toBe(true);
    const page = read("app/use-cases/page.tsx");
    const gallery = read("components/marketing/UseCasesGallery.tsx");
    expect(page).toContain("MarketingPageShell");
    expect(page).toContain("MarketingDirectoryHero");
    expect(page).toContain("UseCasesGallery");
    expect(page).toContain("data-use-cases-page");
    expect(page).toContain("USE_CASES_COPY.closeHref");
    expect(gallery).toContain("data-use-cases-list");
    expect(gallery).toContain("data-use-case-video");
    expect(gallery).toContain("data-use-case-pdfs");
    expect(gallery).toContain("data-console-media");
    expect(gallery).toContain("aspect-video");
    expect(gallery).toContain('loading="lazy"');
    expect(gallery).toContain("videoEmbedUrl");
    expect(gallery).toContain("youtubeThumbnailUrl");
    expect(gallery).toContain("hashchange");

    expect(USE_CASES).toHaveLength(7);
    expect(USE_CASES.map((item) => item.id)).toEqual([
      "university-education",
      "university-class-as-a-whole",
      "schools-k12",
      "lms-academy",
      "technical-hiring",
      "ai-tutors",
      "ai-use",
    ]);
    expect(USE_CASES.map((item) => item.videoId)).toEqual([
      "GbkkbBN7wUU",
      "7BUqc_q2QgE",
      "Ft4lU2HI70U",
      ASSESSMENT_DECK_VIDEO_ID,
      "sO3iM_2-FD8",
      "H5OZBeE8EE4",
      "PW8Rf_essC8",
    ]);
    expect(USE_CASES.map((item) => item.videoEmbedUrl)).toEqual([
      "https://www.youtube-nocookie.com/embed/GbkkbBN7wUU",
      "https://www.youtube-nocookie.com/embed/7BUqc_q2QgE",
      "https://www.youtube-nocookie.com/embed/Ft4lU2HI70U",
      ASSESSMENT_DECK_VIDEO_EMBED_URL,
      "https://www.youtube-nocookie.com/embed/sO3iM_2-FD8",
      "https://www.youtube-nocookie.com/embed/H5OZBeE8EE4",
      "https://www.youtube-nocookie.com/embed/PW8Rf_essC8",
    ]);
    expect(USE_CASES_DIRECTORY.map((item) => item.href)).toEqual([
      "#university-education",
      "#university-class-as-a-whole",
      "#schools-k12",
      "#lms-academy",
      "#technical-hiring",
      "#ai-tutors",
      "#ai-use",
      "#start",
    ]);
    expect(USE_CASES_COPY.closeCta).toBe("Discuss your use case");
    expect(USE_CASES_COPY.closeHref).toBe(ENTERPRISE_SETUP_MAILTO);
    expect(USE_CASES_COPY.links.map((link) => link.href)).toContain(LEARNER_SIMULATION_HREF);
    expect(LEARNER_SIMULATION_HREF).toBe(`${EMBEDDINGS_API_PATH}#learner-simulation`);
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

  it("ships a sample case study PDF and a slide deck PDF for every use case", () => {
    expect(USE_CASES_COPY.caseStudyPdfLabel).toBe("Sample case study (PDF)");
    expect(USE_CASES_COPY.deckPdfLabel).toBe("Slide deck (PDF)");
    const en = JSON.parse(read("messages/en.json")) as {
      useCasesPage: { sampleCaseStudyPdf: string; slideDeckPdf: string };
    };
    expect(en.useCasesPage.sampleCaseStudyPdf).toBe(USE_CASES_COPY.caseStudyPdfLabel);
    expect(en.useCasesPage.slideDeckPdf).toBe(USE_CASES_COPY.deckPdfLabel);

    for (const item of USE_CASES) {
      if (item.id === "schools-k12") {
        expect(item.caseStudyPdf).toBeUndefined();
        expect(item.deckPdf).toBeUndefined();
        continue;
      }
      const pdfId = item.id === "university-class-as-a-whole" ? "university-education" : item.id;
      expect(item.caseStudyPdf).toBe(`/use-cases/${pdfId}-case-study.pdf`);
      expect(item.deckPdf).toBe(`/use-cases/${pdfId}-deck.pdf`);
      expect(existsSync(join(ROOT, "public", item.caseStudyPdf!.replace(/^\//, "")))).toBe(true);
      expect(existsSync(join(ROOT, "public", item.deckPdf!.replace(/^\//, "")))).toBe(true);
    }

    const gallery = read("components/marketing/UseCasesGallery.tsx");
    expect(gallery).toContain("item.caseStudyPdf");
    expect(gallery).toContain("item.deckPdf");
    expect(gallery).toContain('target="_blank"');
    expect(gallery).toContain('rel="noopener noreferrer"');
    expect(gallery).toContain("useCasesPage.sampleCaseStudyPdf");
    expect(gallery).toContain("useCasesPage.slideDeckPdf");
    expect(gallery).not.toContain("item.deckHref");
    expect(gallery).not.toContain("item.slidesHref");
    expect(existsSync(join(ROOT, "public/docs/university-demo-key-slides.pdf"))).toBe(false);
  });

  it("adds an LMS and private academy card for The Assessment Deck without changing existing demos", () => {
    const academy = USE_CASES.find((item) => item.id === "lms-academy");
    expect(academy?.title).toBe("Online academies and LMS courses");
    expect(academy?.videoId).toBe(ASSESSMENT_DECK_VIDEO_ID);
    expect(ASSESSMENT_DECK_VIDEO_ID).toBe("zYCX2gVaAG4");
    expect(academy?.videoEmbedUrl).toBe(ASSESSMENT_DECK_VIDEO_EMBED_URL);
    expect(academy?.videoWatchUrl).toBe(ASSESSMENT_DECK_VIDEO_HREF);
    expect(ASSESSMENT_DECK_VIDEO_HREF).toBe("https://youtu.be/zYCX2gVaAG4");
    expect(ASSESSMENT_DECK_VIDEO_EMBED_URL).toBe(
      "https://www.youtube-nocookie.com/embed/zYCX2gVaAG4",
    );
    expect(youtubeThumbnailUrl(ASSESSMENT_DECK_VIDEO_ID)).toBe(
      "https://i.ytimg.com/vi/zYCX2gVaAG4/hqdefault.jpg",
    );
    expect(academy?.eyebrow).not.toMatch(/university/i);
    expect([academy?.title, academy?.summary, ...(academy?.details.flatMap((d) => [d.label, d.body]) ?? [])].join("\n")).not.toMatch(
      /\b(exam|exams)\b/i,
    );

    const university = USE_CASES.find((item) => item.id === "university-education");
    expect(university?.videoId).toBe("GbkkbBN7wUU");
    expect(university).not.toHaveProperty("walkthroughHref");
    expect(USE_CASES.filter((item) => item.videoId === ASSESSMENT_DECK_VIDEO_ID).map((item) => item.id)).toEqual([
      "lms-academy",
    ]);
  });

  it("adds a class-as-a-whole Rookmere university demo next to the existing university video", () => {
    const university = USE_CASES.find((item) => item.id === "university-education");
    const classAsAWhole = USE_CASES.find((item) => item.id === "university-class-as-a-whole");
    expect(university?.videoId).toBe("GbkkbBN7wUU");
    expect(classAsAWhole?.eyebrow).toBe("UNIVERSITY AND EDUCATION");
    expect(classAsAWhole?.hint).toBe("4 min demo");
    expect(classAsAWhole?.title).toBe("The class as a whole: a Rookmere University demo");
    expect(classAsAWhole?.videoTitle).toBe("The class as a whole: a Rookmere University demo");
    expect(classAsAWhole?.videoId).toBe("7BUqc_q2QgE");
    expect(classAsAWhole?.videoEmbedUrl).toBe("https://www.youtube-nocookie.com/embed/7BUqc_q2QgE");
    expect(classAsAWhole?.videoWatchUrl).toBe("https://youtu.be/7BUqc_q2QgE");
    expect(youtubeThumbnailUrl("7BUqc_q2QgE")).toBe("https://i.ytimg.com/vi/7BUqc_q2QgE/hqdefault.jpg");
    expect(classAsAWhole?.summary).toContain("All data is fictional");
    expect(classAsAWhole?.caseStudyPdf).toBe(university?.caseStudyPdf);
    expect(classAsAWhole?.deckPdf).toBe(university?.deckPdf);
    expect(USE_CASES.map((item) => item.id).indexOf("university-class-as-a-whole")).toBe(
      USE_CASES.map((item) => item.id).indexOf("university-education") + 1,
    );
  });

  it("adds a K-12 demo card after the university cards and before lms-academy", () => {
    const k12 = USE_CASES.find((item) => item.id === "schools-k12");
    expect(k12?.eyebrow).toBe("SCHOOLS AND K-12");
    expect(k12?.directoryLabel).toBe("Schools & K-12");
    expect(k12?.hint).toBe("3 min demo");
    expect(k12?.title).toBe("Uncertain Systems for younger students: a K-12 demo");
    expect(k12?.videoTitle).toBe("Uncertain Systems for younger students: a K-12 demo");
    expect(k12?.videoId).toBe("Ft4lU2HI70U");
    expect(k12?.videoEmbedUrl).toBe("https://www.youtube-nocookie.com/embed/Ft4lU2HI70U");
    expect(k12?.videoWatchUrl).toBe("https://youtu.be/Ft4lU2HI70U");
    expect(youtubeThumbnailUrl("Ft4lU2HI70U")).toBe("https://i.ytimg.com/vi/Ft4lU2HI70U/hqdefault.jpg");
    expect(k12?.summary).toContain("Fernhollow Primary");
    expect(k12?.summary).toContain("made-up school");
    expect(k12?.caseStudyPdf).toBeUndefined();
    expect(k12?.deckPdf).toBeUndefined();
    expect(k12?.details).toHaveLength(4);
    expect(k12?.details.map((d) => d.label)).toEqual([
      "The problem",
      "What the student does",
      "What the teacher sees",
      "How it fits",
    ]);
    const ids = USE_CASES.map((item) => item.id);
    expect(ids.indexOf("schools-k12")).toBe(ids.indexOf("university-class-as-a-whole") + 1);
    expect(ids.indexOf("schools-k12")).toBe(ids.indexOf("lms-academy") - 1);
  });
});
