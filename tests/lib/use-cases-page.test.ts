/**
 * Public Use cases page: a browsable gallery of privacy-friendly YouTube
 * walkthroughs, with a lightweight player that lazy-loads youtube-nocookie embeds.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MAIN_NAV_PRODUCT_LINKS, USE_CASES_NAV_LINK } from "@/lib/marketing/nav";
import { EMBEDDINGS_API_PATH, ENTERPRISE_SETUP_MAILTO, USE_CASES_PATH } from "@/lib/marketing/paths";
import { PROFESSORS_DECK_SLIDES } from "@/lib/marketing/professors-deck";
import {
  ASSESSMENT_DECK_VIDEO_EMBED_URL,
  ASSESSMENT_DECK_VIDEO_HREF,
  ASSESSMENT_DECK_VIDEO_ID,
  EMBEDDINGS_PROOF_OF_WORK_VIDEO_EMBED_URL,
  EMBEDDINGS_PROOF_OF_WORK_VIDEO_HREF,
  EMBEDDINGS_PROOF_OF_WORK_VIDEO_ID,
  FEATURED_PROFESSORS_USE_CASE,
  FEATURED_USE_CASE,
  FEATURED_USE_CASES,
  LEARNER_SIMULATION_HREF,
  PROFESSORS_VALUE_STREAMS_VIDEO_EMBED_URL,
  PROFESSORS_VALUE_STREAMS_VIDEO_HREF,
  PROFESSORS_VALUE_STREAMS_VIDEO_ID,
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
      "NUGECx5YwJ8",
      "VyBY-hVe0_A",
      "4N3k54n9GzU",
      ASSESSMENT_DECK_VIDEO_ID,
      "yGQ2m7vo-Aw",
      "SQ5m_l2a-48",
      "s_tr6fDSH_k",
    ]);
    expect(USE_CASES.map((item) => item.videoEmbedUrl)).toEqual([
      "https://www.youtube-nocookie.com/embed/NUGECx5YwJ8",
      "https://www.youtube-nocookie.com/embed/VyBY-hVe0_A",
      "https://www.youtube-nocookie.com/embed/4N3k54n9GzU",
      ASSESSMENT_DECK_VIDEO_EMBED_URL,
      "https://www.youtube-nocookie.com/embed/yGQ2m7vo-Aw",
      "https://www.youtube-nocookie.com/embed/SQ5m_l2a-48",
      "https://www.youtube-nocookie.com/embed/s_tr6fDSH_k",
    ]);
    expect(USE_CASES.map((item) => item.thumbnailSrc)).toEqual([
      "/use-cases/university-education-thumb.jpg",
      "/use-cases/class-view-thumb.jpg",
      "/use-cases/k12-thumb.jpg",
      "/use-cases/lms-academy-thumb.jpg",
      "/use-cases/technical-hiring-thumb.jpg",
      "/use-cases/ai-tutors-thumb.jpg",
      "/use-cases/ai-use-thumb.jpg",
    ]);
    for (const src of USE_CASES.map((item) => item.thumbnailSrc)) {
      expect(existsSync(join(ROOT, "public", src!.replace(/^\//, "")))).toBe(true);
    }
    expect(USE_CASES_DIRECTORY.map((item) => item.href)).toEqual([
      "#professors-value-streams",
      "#embeddings-proof-of-work",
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
    expect(text).not.toMatch(/\b(scoring|score|scores|profiling|profile|profiles|landed|anonymous)\b/i);
    expect(text).not.toMatch(/full privacy/i);
    expect(text).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(/\b(cheat|cheating|proctor|proctoring)\b/i);
    expect(text).not.toMatch(/\u2014/);
    expect(text).not.toMatch(/flowcfg|96-d|genModel|projectedPolicy|channel_vectors|transformer|neural|trained on|training data/i);
    expect(text).toContain("v3 proof-of-work embeddings");
    expect(text).toContain("distance to the reference embeddings");
    expect(text).toContain("Uncertainty reduction");
    expect(text).not.toMatch(/closeness to the reference/i);
    expect(text).not.toMatch(/skills embeddings model|AI-use embeddings model/i);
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
        expect(item.deckPdf).toBe("/use-cases/k12-deck.pdf");
      } else if (item.id === "university-class-as-a-whole") {
        expect(item.caseStudyPdf).toBe("/use-cases/university-education-case-study.pdf");
        expect(item.deckPdf).toBe("/use-cases/class-view-deck.pdf");
      } else {
        expect(item.caseStudyPdf).toBe(`/use-cases/${item.id}-case-study.pdf`);
        expect(item.deckPdf).toBe(`/use-cases/${item.id}-deck.pdf`);
      }
      if (item.caseStudyPdf) {
        expect(existsSync(join(ROOT, "public", item.caseStudyPdf.replace(/^\//, "")))).toBe(true);
      }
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
    expect(ASSESSMENT_DECK_VIDEO_ID).toBe("C7OJUvi8FXE");
    expect(academy?.videoEmbedUrl).toBe(ASSESSMENT_DECK_VIDEO_EMBED_URL);
    expect(academy?.videoWatchUrl).toBe(ASSESSMENT_DECK_VIDEO_HREF);
    expect(ASSESSMENT_DECK_VIDEO_HREF).toBe("https://youtu.be/C7OJUvi8FXE");
    expect(ASSESSMENT_DECK_VIDEO_EMBED_URL).toBe(
      "https://www.youtube-nocookie.com/embed/C7OJUvi8FXE",
    );
    expect(academy?.thumbnailSrc).toBe("/use-cases/lms-academy-thumb.jpg");
    expect(youtubeThumbnailUrl(ASSESSMENT_DECK_VIDEO_ID)).toBe(
      "https://i.ytimg.com/vi/C7OJUvi8FXE/hqdefault.jpg",
    );
    expect(academy?.eyebrow).not.toMatch(/university/i);
    expect([academy?.title, academy?.summary, ...(academy?.details.flatMap((d) => [d.label, d.body]) ?? [])].join("\n")).not.toMatch(
      /\b(exam|exams)\b/i,
    );

    const university = USE_CASES.find((item) => item.id === "university-education");
    expect(university?.videoId).toBe("NUGECx5YwJ8");
    expect(university).not.toHaveProperty("walkthroughHref");
    expect(USE_CASES.filter((item) => item.videoId === ASSESSMENT_DECK_VIDEO_ID).map((item) => item.id)).toEqual([
      "lms-academy",
    ]);
  });

  it("adds a class-as-a-whole Rookmere university demo next to the existing university video", () => {
    const university = USE_CASES.find((item) => item.id === "university-education");
    const classAsAWhole = USE_CASES.find((item) => item.id === "university-class-as-a-whole");
    expect(university?.videoId).toBe("NUGECx5YwJ8");
    expect(classAsAWhole?.eyebrow).toBe("UNIVERSITY AND EDUCATION");
    expect(classAsAWhole?.hint).toBe("3 min demo");
    expect(classAsAWhole?.title).toBe("The class as a whole: a Rookmere University demo");
    expect(classAsAWhole?.videoTitle).toBe("The class as a whole: a Rookmere University demo");
    expect(classAsAWhole?.videoId).toBe("VyBY-hVe0_A");
    expect(classAsAWhole?.videoEmbedUrl).toBe("https://www.youtube-nocookie.com/embed/VyBY-hVe0_A");
    expect(classAsAWhole?.videoWatchUrl).toBe("https://youtu.be/VyBY-hVe0_A");
    expect(classAsAWhole?.thumbnailSrc).toBe("/use-cases/class-view-thumb.jpg");
    expect(youtubeThumbnailUrl("VyBY-hVe0_A")).toBe("https://i.ytimg.com/vi/VyBY-hVe0_A/hqdefault.jpg");
    expect(classAsAWhole?.summary).toContain("All data is fictional");
    expect(classAsAWhole?.caseStudyPdf).toBe(university?.caseStudyPdf);
    expect(classAsAWhole?.deckPdf).toBe("/use-cases/class-view-deck.pdf");
    expect(USE_CASES.map((item) => item.id).indexOf("university-class-as-a-whole")).toBe(
      USE_CASES.map((item) => item.id).indexOf("university-education") + 1,
    );
  });

  it("adds a K-12 demo card after the university cards and before lms-academy", () => {
    const k12 = USE_CASES.find((item) => item.id === "schools-k12");
    expect(k12?.eyebrow).toBe("SCHOOLS AND K-12");
    expect(k12?.directoryLabel).toBe("Schools & K-12");
    expect(k12?.hint).toBe("2 min demo");
    expect(k12?.title).toBe("Uncertain Systems for younger students: a K-12 demo");
    expect(k12?.videoTitle).toBe("Uncertain Systems for younger students: a K-12 demo");
    expect(k12?.videoId).toBe("4N3k54n9GzU");
    expect(k12?.videoEmbedUrl).toBe("https://www.youtube-nocookie.com/embed/4N3k54n9GzU");
    expect(k12?.videoWatchUrl).toBe("https://youtu.be/4N3k54n9GzU");
    expect(k12?.thumbnailSrc).toBe("/use-cases/k12-thumb.jpg");
    expect(youtubeThumbnailUrl("4N3k54n9GzU")).toBe("https://i.ytimg.com/vi/4N3k54n9GzU/hqdefault.jpg");
    expect(k12?.summary).toContain("Fernhollow Primary");
    expect(k12?.summary).toContain("made-up school");
    expect(k12?.caseStudyPdf).toBeUndefined();
    expect(k12?.deckPdf).toBe("/use-cases/k12-deck.pdf");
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

  it("places a featured embeddings-for-proof-of-work card above the gallery", () => {
    const page = read("app/use-cases/page.tsx");
    const gallery = read("components/marketing/UseCasesGallery.tsx");
    expect(page).toContain("FEATURED_USE_CASES");
    expect(page).toContain("featured={FEATURED_USE_CASES}");
    expect(gallery).toContain("data-use-case-featured");
    expect(gallery).toContain("USE_CASES_COPY.featuredLabel");
    expect(gallery).toContain("item.thumbnailSrc");
    expect(USE_CASES_COPY.featuredLabel).toBe("Featured");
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
    expect(FEATURED_USE_CASE.deckPdf).toBe("/use-cases/embeddings-proof-of-work-deck.pdf");
    expect(FEATURED_USE_CASE.thumbnailSrc).toBe("/use-cases/embeddings-proof-of-work-thumb.png");
    expect(FEATURED_USE_CASE.details).toEqual([]);
    expect(existsSync(join(ROOT, "public/use-cases/embeddings-proof-of-work-deck.pdf"))).toBe(true);
    expect(existsSync(join(ROOT, "public/use-cases/embeddings-proof-of-work-thumb.png"))).toBe(true);
    expect(USE_CASES.map((item) => item.id)).not.toContain("embeddings-proof-of-work");
    expect(USE_CASES_DIRECTORY.map((item) => item.href)).toContain("#embeddings-proof-of-work");
  });

  it("places a featured professors card with the value-streams video and deck", () => {
    const page = read("app/use-cases/page.tsx");
    const gallery = read("components/marketing/UseCasesGallery.tsx");
    const viewer = read("components/marketing/UseCaseDeckViewer.tsx");
    expect(page).toContain("featured={FEATURED_USE_CASES}");
    expect(gallery).toContain("data-use-case-featured");
    expect(gallery).toContain("data-use-case-featured-media");
    expect(gallery).toContain("UseCaseDeckViewer");
    expect(viewer).toContain("lg:grid-cols-2");
    expect(viewer).toContain("lg:col-span-2");
    expect(viewer).toContain("data-use-case-deck");
    expect(viewer).toContain("ArrowLeft");
    expect(viewer).toContain("ArrowRight");
    expect(viewer).toContain("onTouchStart");
    expect(viewer).toContain('loading={slideIndex === 0 ? "eager" : "lazy"}');
    expect(viewer).not.toMatch(/pdfjs|PDF\.js|react-pdf/i);
    expect(gallery).not.toMatch(/pdfjs|PDF\.js|react-pdf/i);

    expect(FEATURED_USE_CASES.map((item) => item.id)).toEqual([
      "professors-value-streams",
      "embeddings-proof-of-work",
    ]);
    expect(FEATURED_PROFESSORS_USE_CASE.id).toBe("professors-value-streams");
    expect(FEATURED_PROFESSORS_USE_CASE.title).toBe("Three Ways to See How Your Students Work");
    expect(FEATURED_PROFESSORS_USE_CASE.videoTitle).toBe("Three Ways to See How Your Students Work");
    expect(FEATURED_PROFESSORS_USE_CASE.summary).toContain("Reference");
    expect(FEATURED_PROFESSORS_USE_CASE.summary).toContain("Skills");
    expect(FEATURED_PROFESSORS_USE_CASE.summary).toContain("AI use");
    expect(
      [
        FEATURED_PROFESSORS_USE_CASE.summary,
        FEATURED_PROFESSORS_USE_CASE.title,
        USE_CASES_COPY.professorsDeckLabel,
        ...PROFESSORS_DECK_SLIDES.map((slide) => slide.alt),
      ].join("\n"),
    ).not.toMatch(/\b(cluster|clusters|approach|approaches|scoring|profiling)\b/i);
    expect(FEATURED_PROFESSORS_USE_CASE.hint).toBe("walkthrough");
    expect(FEATURED_PROFESSORS_USE_CASE.videoId).toBe(PROFESSORS_VALUE_STREAMS_VIDEO_ID);
    expect(PROFESSORS_VALUE_STREAMS_VIDEO_ID).toBe("ZngvgNzFNPY");
    expect(FEATURED_PROFESSORS_USE_CASE.videoEmbedUrl).toBe(PROFESSORS_VALUE_STREAMS_VIDEO_EMBED_URL);
    expect(FEATURED_PROFESSORS_USE_CASE.videoWatchUrl).toBe(PROFESSORS_VALUE_STREAMS_VIDEO_HREF);
    expect(FEATURED_PROFESSORS_USE_CASE.videoEmbedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/ZngvgNzFNPY",
    );
    expect(FEATURED_PROFESSORS_USE_CASE.caseStudyPdf).toBeUndefined();
    expect(FEATURED_PROFESSORS_USE_CASE.deckPdf).toBe("/use-cases/professors-value-streams-deck.pdf");
    expect(FEATURED_PROFESSORS_USE_CASE.thumbnailSrc).toBe(
      "/use-cases/professors-value-streams-thumb.jpg",
    );
    expect(FEATURED_PROFESSORS_USE_CASE.deckSlides).toEqual(PROFESSORS_DECK_SLIDES);
    expect(FEATURED_PROFESSORS_USE_CASE.details).toEqual([]);
    expect(PROFESSORS_DECK_SLIDES).toHaveLength(12);
    expect(USE_CASES_COPY.downloadPdfLabel).toBe("Download PDF");
    expect(USE_CASES.every((item) => item.deckSlides === undefined)).toBe(true);
    expect(USE_CASES.map((item) => item.id)).not.toContain("professors-value-streams");
    expect(existsSync(join(ROOT, "public/use-cases/professors-value-streams-deck.pdf"))).toBe(true);
    expect(existsSync(join(ROOT, "public/use-cases/professors-value-streams-thumb.jpg"))).toBe(true);

    for (const [i, slide] of PROFESSORS_DECK_SLIDES.entries()) {
      expect(slide.src).toBe(`/use-cases/professors-deck/page-${String(i + 1).padStart(2, "0")}.webp`);
      expect(existsSync(join(ROOT, "public", slide.src.replace(/^\//, "")))).toBe(true);
      expect(slide.alt.length).toBeGreaterThan(12);
    }

    const en = JSON.parse(read("messages/en.json")) as {
      useCasesPage: { downloadPdf: string; slidePage: string; professorsDeckLabel: string };
    };
    expect(en.useCasesPage.downloadPdf).toBe("Download PDF");
    expect(en.useCasesPage.slidePage).toBe("{current} / {total}");
    expect(en.useCasesPage.professorsDeckLabel).toBe(USE_CASES_COPY.professorsDeckLabel);
    expect(USE_CASES_DIRECTORY[0]?.href).toBe("#professors-value-streams");
  });
});
