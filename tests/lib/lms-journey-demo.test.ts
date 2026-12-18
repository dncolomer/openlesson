import { createElement } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LmsJourneyDemo } from "@/components/demo/lms-journey-demo";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import {
  LMS_DEMO_CATALOG_TITLE,
  LMS_DEMO_STUDENT_RUNS,
  MOODLE_DEMO_FLOW_TOKEN,
  PUBLIC_MOODLE_DEMO_PATH,
  demoJourneyTree,
  isDemoJourneyToken,
  overlayDemoJourneyReadings,
  presentDemoJourneyReadings,
} from "@/lib/demo/lms-journey";
import { emptyLtiActivityCohort, type LtiActivityResultsModel } from "@/lib/lti/activity-results";
import { PROFESSOR_JOURNEY_STEPS } from "@/lib/lti/professor-journey";
import { presentThreeReadingsFromLti } from "@/lib/readings/three-readings";

const ROOT = join(__dirname, "../..");
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat|cluster)\b/i;

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function emptyDemoResults(): LtiActivityResultsModel {
  return {
    protocolName: LMS_DEMO_CATALOG_TITLE,
    previewHref: "/a/moodle-sandbox-4e62229d1c6e?lti=1",
    publicToken: MOODLE_DEMO_FLOW_TOKEN,
    learners: [],
    clusters: [],
    histogram: [],
    cohort: emptyLtiActivityCohort(),
    learnerSessions: {},
    learnerTimelines: {},
  };
}

describe("LMS professor-journey demos", () => {
  it("seeds a ready catalog problem and three simulated student runs", () => {
    const canvas = presentDemoJourneyReadings({ lms: "canvas" });
    const moodle = presentDemoJourneyReadings({ lms: "moodle" });
    expect(canvas.title).toBe(LMS_DEMO_CATALOG_TITLE);
    expect(moodle.subtitle).toBe("Simulated Moodle demo");
    expect(canvas.classView.reference.sessionCount).toBe(3);
    expect(canvas.classView.reference.storedDistanceCount).toBe(2);
    expect(canvas.classView.reference.professorCount).toBe(1);
    expect(LMS_DEMO_STUDENT_RUNS).toHaveLength(3);
    expect(demoJourneyTree().branches.length).toBeGreaterThan(1);
    expect(isDemoJourneyToken(MOODLE_DEMO_FLOW_TOKEN)).toBe(true);
    expect(isDemoJourneyToken("other")).toBe(false);
  });

  it("overlays labelled simulated class readings on empty demo tokens only", () => {
    const empty = presentThreeReadingsFromLti(emptyDemoResults());
    expect(empty.classView.reference.storedDistanceCount).toBe(0);
    const overlay = overlayDemoJourneyReadings(MOODLE_DEMO_FLOW_TOKEN, empty);
    expect(overlay.simulated).toBe(true);
    expect(overlay.classView.reference.storedDistanceCount).toBe(2);
    const live = presentDemoJourneyReadings();
    expect(overlayDemoJourneyReadings(MOODLE_DEMO_FLOW_TOKEN, live).classView.reference.storedDistanceCount).toBe(
      live.classView.reference.storedDistanceCount,
    );
    expect(overlayDemoJourneyReadings("not-a-demo", empty).classView.reference.storedDistanceCount).toBe(0);
  });

  it("renders the six filmable steps for Moodle and Canvas LMS", () => {
    const readings = presentDemoJourneyReadings({ lms: "moodle" });
    const html = renderToStaticMarkup(
      createElement(LmsJourneyDemo, { lms: "moodle", readings, tree: demoJourneyTree() }),
    );
    expect(html).toContain("data-lms-journey-demo=\"moodle\"");
    expect(html).toContain("data-demo-moodle");
    expect(html).toContain("Moodle demo");
    expect(html).toContain("Add an activity or resource");
    for (const step of PROFESSOR_JOURNEY_STEPS) {
      expect(html).toContain(`data-lms-journey-step="${step.id}"`);
      expect(html).toContain(step.title);
    }
    expect(html).toContain(LMS_DEMO_CATALOG_TITLE);
    expect(html).toContain("P(sick | +)");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("\u2014");
    expect(html).not.toContain("knowledge region");

    const canvasHtml = renderToStaticMarkup(
      createElement(LmsJourneyDemo, {
        lms: "canvas",
        readings: presentDemoJourneyReadings({ lms: "canvas" }),
        tree: demoJourneyTree(),
      }),
    );
    expect(canvasHtml).toContain("data-demo-canvas");
    expect(canvasHtml).toContain("Canvas LMS sandbox");
    expect(canvasHtml).toContain("External Tool");
  });

  it("shows simulated class readings on an empty demo token results view", () => {
    const html = renderToStaticMarkup(createElement(LtiActivityResultsView, { model: emptyDemoResults() }));
    expect(html).toContain("data-three-readings-class");
    expect(html).toContain("Reference");
    expect(html).toContain("Skills");
    expect(html).toContain("AI use");
    expect(html).toContain("data-three-readings-tablist");
    expect(html).not.toContain("data-three-readings-class-summary");
    expect(html).not.toContain("data-three-readings-simulated");
  });

  it("ships Moodle and Canvas demo pages and does not write production databases", () => {
    expect(PUBLIC_MOODLE_DEMO_PATH).toBe("/demo/moodle");
    expect(read("app/demo/moodle/page.tsx")).toContain("LmsJourneyDemo");
    expect(read("app/demo/canvas/page.tsx")).toContain("PUBLIC_DEMO_HUB_PATH");
    expect(read("docs/integrations/lti/SKILL.md")).toContain("/demo/moodle");
    expect(read("docs/integrations/lti/SKILL.md")).toContain("/demo/canvas");
    expect(read("docs/integrations/lti/SKILL.md")).toContain("does not edit Railway settings");
    expect(read("scripts/local-dev/dev-local.mjs")).toContain("embeddings_problem_id");
    expect(read("scripts/local-dev/mock-services.mjs")).toContain("PI-201 · P(sick | +)");
    expect(read("scripts/local-dev/mock-services.mjs")).toContain('reference_source: "professor"');
    expect(read("lib/lti/activity-results-load.ts")).toContain("publicToken: loaded.token");
    expect(presentDemoJourneyReadings().classView.reference.sessionCount).toBe(3);
  });
});
