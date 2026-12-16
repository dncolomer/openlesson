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
  ACADEMIC_TEACHING_VIDEO_ID,
  EMBEDDINGS_PROOF_OF_WORK_VIDEO_EMBED_URL,
  EMBEDDINGS_PROOF_OF_WORK_VIDEO_HREF,
  EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID,
  FEATURED_USE_CASE,
  FEATURED_USE_CASES,
  K12_SCHOOLS_VIDEO_ID,
  LEARNER_SIMULATION_HREF,
  RECRUITMENT_HIRING_VIDEO_ID,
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
    expect(gallery).toContain("data-use-case-featured");
    expect(gallery).toContain("data-use-case-video");
    expect(gallery).toContain("data-use-case-pdfs");
    expect(gallery).toContain("data-console-media");
    expect(gallery).toContain("aspect-video");
    expect(gallery).toContain('loading="lazy"');
    expect(gallery).toContain("videoEmbedUrl");
    expect(gallery).toContain("youtubeThumbnailUrl");
    expect(gallery).toContain("hashchange");
    expect(gallery).toContain("lg:grid-cols-3");

    expect(USE_CASES).toHaveLength(3);
    expect(USE_CASES.map((item) => item.id)).toEqual([
      "academic-teaching",
      "recruitment-hiring",
      "k12-schools",
    ]);
    expect(USE_CASES.map((item) => item.videoId)).toEqual([
      ACADEMIC_TEACHING_VIDEO_ID,
      RECRUITMENT_HIRING_VIDEO_ID,
      K12_SCHOOLS_VIDEO_ID,
    ]);
    expect(USE_CASES.map((item) => item.videoEmbedUrl)).toEqual([
      "https://www.youtube-nocookie.com/embed/8LKqELaOdVY",
      "https://www.youtube-nocookie.com/embed/Up46UDUKrE8",
      "https://www.youtube-nocookie.com/embed/ZYWTiouhXcU",
    ]);
    expect(USE_CASES.map((item) => item.videoWatchUrl)).toEqual([
      "https://youtu.be/8LKqELaOdVY",
      "https://youtu.be/Up46UDUKrE8",
      "https://youtu.be/ZYWTiouhXcU",
    ]);
    expect(USE_CASES_DIRECTORY.map((item) => item.href)).toEqual([
      "#embeddings-proof-of-work",
      "#academic-teaching",
      "#recruitment-hiring",
      "#k12-schools",
      "#start",
    ]);
    expect(USE_CASES_COPY.directoryTitle).toBe("One intro, three use cases.");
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
    expect(text).not.toMatch(/\b(scoring|score|scores|profiling|profile|profiles|landed|anonymous)\b/i);
    expect(text).not.toMatch(/\bskills?\b/i);
    expect(text).not.toMatch(/full privacy/i);
    expect(text).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(/\b(cheat|cheating|proctor|proctoring)\b/i);
    expect(text).not.toMatch(/\u2014/);
    expect(text).not.toMatch(/flowcfg|96-d|genModel|projectedPolicy|channel_vectors|transformer|neural|trained on|training data/i);
  });

  it("ships a one-pager PDF and a slide deck PDF for every main use case", () => {
    expect(USE_CASES_COPY.onePagerPdfLabel).toBe("One-pager (PDF)");
    expect(USE_CASES_COPY.deckPdfLabel).toBe("Slide deck (PDF)");
    const en = JSON.parse(read("messages/en.json")) as {
      useCasesPage: { onePagerPdf: string; slideDeckPdf: string };
    };
    expect(en.useCasesPage.onePagerPdf).toBe(USE_CASES_COPY.onePagerPdfLabel);
    expect(en.useCasesPage.slideDeckPdf).toBe(USE_CASES_COPY.deckPdfLabel);

    const expectedPdfs = {
      "academic-teaching": {
        onePagerPdf: "/use-cases/uncertain-systems-academic-one-pager.pdf",
        deckPdf: "/use-cases/uncertain-systems-academic-deck.pdf",
      },
      "recruitment-hiring": {
        onePagerPdf: "/use-cases/uncertain-systems-recruitment-one-pager.pdf",
        deckPdf: "/use-cases/uncertain-systems-recruitment-deck.pdf",
      },
      "k12-schools": {
        onePagerPdf: "/use-cases/uncertain-systems-k12-one-pager.pdf",
        deckPdf: "/use-cases/uncertain-systems-k12-deck.pdf",
      },
    } as const;

    for (const item of USE_CASES) {
      const expected = expectedPdfs[item.id as keyof typeof expectedPdfs];
      expect(item.onePagerPdf).toBe(expected.onePagerPdf);
      expect(item.deckPdf).toBe(expected.deckPdf);
      expect(existsSync(join(ROOT, "public", item.onePagerPdf!.replace(/^\//, "")))).toBe(true);
      expect(existsSync(join(ROOT, "public", item.deckPdf!.replace(/^\//, "")))).toBe(true);
    }

    expect(existsSync(join(ROOT, "public/use-cases/university-education-deck.pdf"))).toBe(true);
    expect(existsSync(join(ROOT, "public/use-cases/k12-deck.pdf"))).toBe(true);

    const gallery = read("components/marketing/UseCasesGallery.tsx");
    expect(gallery).toContain("item.onePagerPdf");
    expect(gallery).toContain("item.deckPdf");
    expect(gallery).toContain('target="_blank"');
    expect(gallery).toContain('rel="noopener noreferrer"');
    expect(gallery).toContain("useCasesPage.onePagerPdf");
    expect(gallery).toContain("useCasesPage.slideDeckPdf");
    expect(gallery).not.toContain("item.deckHref");
    expect(gallery).not.toContain("item.slidesHref");
    expect(existsSync(join(ROOT, "public/docs/university-demo-key-slides.pdf"))).toBe(false);
  });

  it("shows academic, recruitment, and K-12 walkthroughs with the new demo videos", () => {
    const academic = USE_CASES.find((item) => item.id === "academic-teaching");
    expect(academic?.directoryLabel).toBe("Academic & teaching");
    expect(academic?.title).toBe("Academic & Teaching");
    expect(academic?.videoTitle).toBe("See How Your Students Reason, Not Just the Final Answer");
    expect(academic?.videoId).toBe("8LKqELaOdVY");
    expect(academic?.summary).toMatch(/universities/i);
    expect(academic?.summary).toMatch(/LMS/i);
    expect(academic?.summary).toMatch(/AI tutors/i);
    expect(youtubeThumbnailUrl(ACADEMIC_TEACHING_VIDEO_ID)).toBe(
      "https://i.ytimg.com/vi/8LKqELaOdVY/hqdefault.jpg",
    );

    const hiring = USE_CASES.find((item) => item.id === "recruitment-hiring");
    expect(hiring?.directoryLabel).toBe("Recruitment & hiring");
    expect(hiring?.title).toBe("Recruitment & Hiring");
    expect(hiring?.videoTitle).toBe("See How Candidates Reason Before the Interview");
    expect(hiring?.videoId).toBe("Up46UDUKrE8");
    expect(hiring?.summary).toMatch(/technical interviews/i);
    expect(hiring?.summary).toMatch(/take-home/i);

    const k12 = USE_CASES.find((item) => item.id === "k12-schools");
    expect(k12?.directoryLabel).toBe("K-12 schools");
    expect(k12?.title).toBe("K-12 Schools");
    expect(k12?.videoTitle).toBe("See How Young Students Got the Answer on the Canvas");
    expect(k12?.videoId).toBe("ZYWTiouhXcU");
    expect(k12?.summary).toMatch(/younger students/i);
    expect(k12?.summary).toMatch(/simplified canvas/i);
    expect(k12?.summary).toMatch(/co-designed/i);
    expect(k12?.details).toHaveLength(4);
    expect(k12?.details.map((d) => d.label)).toEqual([
      "The problem",
      "What the student does",
      "What the teacher sees",
      "How it fits",
    ]);
  });

  it("places a featured embeddings-for-proof-of-work card above the gallery", () => {
    const page = read("app/use-cases/page.tsx");
    const gallery = read("components/marketing/UseCasesGallery.tsx");
    expect(page).toContain("FEATURED_USE_CASES");
    expect(page).toContain("featured={FEATURED_USE_CASES}");
    expect(gallery).toContain("data-use-case-featured");
    expect(gallery).toContain("USE_CASES_COPY.featuredLabel");
    expect(gallery).toContain("item.thumbnailSrc");
    expect(USE_CASES_COPY.featuredLabel).toBe("Featured");
    expect(FEATURED_USE_CASES.map((item) => item.id)).toEqual(["embeddings-proof-of-work"]);
    expect(FEATURED_USE_CASE.id).toBe("embeddings-proof-of-work");
    expect(FEATURED_USE_CASE.title).toBe("What are embeddings for proof of work?");
    expect(FEATURED_USE_CASE.summary).toBe(
      "The idea at the heart of the Uncertain Systems map, explained with dots. Words, films and a student's proof of work on the canvas all become points on one map.",
    );
    expect(FEATURED_USE_CASE.hint).toBe("3 min demo");
    expect(FEATURED_USE_CASE.videoId).toBe(EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID);
    expect(EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID).toBe("TzzSiCeejUs");
    expect(FEATURED_USE_CASE.videoEmbedUrl).toBe(EMBEDDINGS_PROOF_OF_WORK_VIDEO_EMBED_URL);
    expect(FEATURED_USE_CASE.videoWatchUrl).toBe(EMBEDDINGS_PROOF_OF_WORK_VIDEO_HREF);
    expect(FEATURED_USE_CASE.videoEmbedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/TzzSiCeejUs",
    );
    expect(FEATURED_USE_CASE.caseStudyPdf).toBeUndefined();
    expect(FEATURED_USE_CASE.onePagerPdf).toBeUndefined();
    expect(FEATURED_USE_CASE.deckPdf).toBe("/use-cases/embeddings-proof-of-work-deck.pdf");
    expect(FEATURED_USE_CASE.thumbnailSrc).toBe("/use-cases/embeddings-proof-of-work-thumb.png");
    expect(FEATURED_USE_CASE.details).toEqual([]);
    expect(existsSync(join(ROOT, "public/use-cases/embeddings-proof-of-work-deck.pdf"))).toBe(true);
    expect(existsSync(join(ROOT, "public/use-cases/embeddings-proof-of-work-thumb.png"))).toBe(true);
    expect(USE_CASES.map((item) => item.id)).not.toContain("embeddings-proof-of-work");
    expect(USE_CASES.map((item) => item.id)).not.toContain("professors-value-streams");
    expect(USE_CASES_DIRECTORY.map((item) => item.href)).toContain("#embeddings-proof-of-work");
    expect(USE_CASES_DIRECTORY.map((item) => item.href)).not.toContain("#professors-value-streams");
  });
});
