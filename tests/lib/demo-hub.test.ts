import { createElement } from "react";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DemoHub } from "@/components/demo/demo-hub";
import { DemoWorkCanvas } from "@/components/demo/demo-work-canvas";
import { LmsJourneyDemo } from "@/components/demo/lms-journey-demo";
import { presentHostedResultsDemoGroup } from "@/lib/demo/hosted-results-demo";
import {
  HOSTED_MOODLE_LMS_HREF,
  PUBLIC_DEMO_EMBEDDINGS_DECK_PATH,
  PUBLIC_DEMO_HUB_PATH,
  PUBLIC_DEMO_MOODLE_PATH,
  PUBLIC_DEMO_RESULTS_PATH,
  PUBLIC_DEMO_WORK_PATH,
} from "@/lib/demo/demo-hub";
import { demoJourneyTree, presentDemoJourneyReadings } from "@/lib/demo/lms-journey";
import { demoWorkOpeningScene } from "@/lib/demo/demo-work-scene";

const ROOT = join(__dirname, "../..");
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("presentation demo hub", () => {
  it("is the one public demo place with canvas and results launches", () => {
    expect(PUBLIC_DEMO_HUB_PATH).toBe("/demo");
    expect(PUBLIC_DEMO_WORK_PATH).toBe("/demo/work");
    expect(PUBLIC_DEMO_RESULTS_PATH).toBe("/demo/results");
    expect(PUBLIC_DEMO_MOODLE_PATH).toBe("/demo/moodle");
    expect(read("app/demo/page.tsx")).toContain("DemoHub");
    expect(read("app/demo/work/page.tsx")).toContain("DemoWorkCanvas");
    expect(read("app/demo/work/page.tsx")).not.toContain("verification-flow/public");
    expect(read("components/demo/demo-work-canvas.tsx")).toContain("data-demo-work-header");
    expect(read("components/demo/demo-work-canvas.tsx")).toContain(
      "Uncertain Systems · Demo · Local canvas",
    );
    expect(read("components/demo/demo-work-canvas.tsx")).not.toContain("Draw on the board below");
    expect(read("components/demo/demo-work-canvas.tsx")).not.toContain(
      "LMS_DEMO_CATALOG_PROBLEM.challenge",
    );
    expect(read("app/demo/canvas/page.tsx")).toContain("PUBLIC_DEMO_HUB_PATH");
    expect(read("next.config.ts")).toContain('source: "/demo/canvas"');
    expect(read("next.config.ts")).toContain('destination: "/demo"');
    expect(read("proxy.ts")).toContain('pathname === "/demo"');
    expect(demoWorkOpeningScene().elements.length).toBeGreaterThan(0);
  });

  it("renders hub, Moodle walkthrough, and does not use banned copy", () => {
    const hub = renderToStaticMarkup(createElement(DemoHub));
    expect(hub).toContain("data-demo-hub");
    expect(hub).toContain("data-region-theme");
    expect(hub).toContain("data-demo-hub-launch-canvas");
    expect(hub).toContain("data-demo-hub-launch-results");
    expect(hub).toContain("data-demo-hub-launch-embeddings");
    expect(hub).toContain(PUBLIC_DEMO_WORK_PATH);
    expect(hub).toContain(PUBLIC_DEMO_RESULTS_PATH);
    expect(hub).toContain(PUBLIC_DEMO_EMBEDDINGS_DECK_PATH);
    expect(hub).not.toContain(PUBLIC_DEMO_MOODLE_PATH);
    expect(hub).toContain("Demo data");
    expect(hub).toContain("LMS end-to-end demo");
    expect(hub).not.toContain("Walk the course path");
    expect(hub).toContain("data-demo-hub-figure-canvas");
    expect(hub).toContain("data-demo-hub-figure-results");
    expect(hub).toContain("data-demo-hub-figure-embeddings");
    expect(hub).toContain("Embeddings Space Intro");
    expect(hub).toContain("Open deck");
    expect(hub).toContain("max-w-7xl");
    expect(hub).toContain("px-4");
    expect(hub).toContain("sm:px-6");
    expect(hub).toContain("lg:px-8");
    expect(hub).toContain("grid-cols-1");
    expect(hub).toContain("md:grid-cols-2");
    expect(hub).toContain("lg:grid-cols-3");
    expect(hub).toContain("lg:grid-cols-5");
    expect(hub).toContain('target="_blank"');
    expect(hub).toContain('rel="noopener noreferrer"');
    expect(PUBLIC_DEMO_EMBEDDINGS_DECK_PATH).toBe("/use-cases/embeddings-proof-of-work-deck.pdf");
    expect(existsSync(join(ROOT, "public/use-cases/embeddings-proof-of-work-deck.pdf"))).toBe(true);
    expect(read("components/demo/demo-hub.tsx")).toContain("target=\"_blank\"");
    expect(read("components/demo/demo-hub.tsx")).toContain("rel=\"noopener noreferrer\"");
    expect(hub).toContain("data-demo-hub-lms-marks");
    expect(hub).not.toContain("data-demo-hub-moodle-walk");
    expect(hub).not.toContain("Open Moodle walkthrough");
    expect(hub).toContain("data-demo-hub-moodle-lms");
    expect(hub).toContain("Hosted Moodle LMS");
    expect(hub).toContain(HOSTED_MOODLE_LMS_HREF);
    expect(read("app/demo/moodle/page.tsx")).toContain("LmsJourneyDemo");
    expect(hub).toContain("Moodle");
    expect(hub).toContain("Canvas LMS");
    expect(hub).toContain("Blackboard");
    expect(hub).toContain("Brightspace");
    expect(hub).toContain("Google Classroom");
    expect(hub).not.toMatch(/openlesson/i);
    expect(hub).not.toMatch(BANNED);
    expect(hub).not.toContain("\u2014");
    expect(read("components/demo/demo-hub.tsx")).not.toMatch(/\b(skill|scoring|profiling|class)\b/i);
    expect(read("components/demo/demo-hub-figures.tsx")).not.toMatch(/\b(skill|scoring|profiling|class)\b/i);

    const moodle = renderToStaticMarkup(
      createElement(LmsJourneyDemo, {
        lms: "moodle",
        readings: presentDemoJourneyReadings({ lms: "moodle" }),
        tree: demoJourneyTree(),
        resultsModel: presentHostedResultsDemoGroup("lti"),
      }),
    );
    expect(moodle).toContain("data-demo-moodle");
    expect(moodle).toContain("You do not log in on this Uncertain Systems page");
    expect(moodle).toContain('data-lms-journey-step="class-view"');
    expect(moodle).toContain(PUBLIC_DEMO_HUB_PATH);
    expect(moodle).not.toMatch(/openlesson/i);
    expect(moodle).not.toMatch(BANNED);

    const work = renderToStaticMarkup(createElement(DemoWorkCanvas));
    expect(work).toContain("data-demo-work-canvas");
    expect(work).toContain("data-demo-work-header");
    expect(work).toContain("data-demo-work-problem");
    expect(work).toContain("Uncertain Systems · Demo · Local canvas");
    expect(work).toContain("PI-201 · P(sick | +)");
    expect(work).toContain("Demo home");
    expect(work).toContain("Group results");
    expect(work).toContain(PUBLIC_DEMO_HUB_PATH);
    expect(work).toContain(PUBLIC_DEMO_RESULTS_PATH);
    expect(work).not.toContain("Draw on the board below");
    expect(work).not.toMatch(/openlesson/i);
    expect(work).not.toMatch(BANNED);
    expect(work).not.toContain("\u2014");

    const dir = "/opt/cursor/artifacts";
    mkdirSync(dir, { recursive: true });
    const shell = (title: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<style>
  body{margin:0;background:#111113;color:#e4e4e7;font-family:ui-sans-serif,system-ui,sans-serif}
  [data-public-knowledge-region-shell],[data-demo-hub]{min-height:100vh;background:#111113;color:#e4e4e7;
    --kr-bg:#111113;--kr-ink:#e4e4e7;--kr-ink-secondary:#a1a1aa;--kr-ink-muted:#71717a;
    --kr-border:rgba(255,255,255,.25);--kr-border-strong:rgba(255,255,255,.4);
    --kr-surface:#18181b;--kr-accent-fg:#111113;--kr-bar-track:rgba(255,255,255,.08);--kr-bar-fill:#60a5fa}
  .kr-card{background:#18181b;padding:1.5rem;margin-top:1rem;border:1px solid rgba(255,255,255,.2)}
  a{color:#e4e4e7}
</style></head>
<body>${body}</body></html>`;
    writeFileSync(`${dir}/demo-hub.html`, shell("Demo hub", hub));
    writeFileSync(`${dir}/demo-moodle.html`, shell("Moodle demo", moodle));
  });
});
