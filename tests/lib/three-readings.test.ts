import { createElement } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { ThreeReadingsView } from "@/components/readings/three-readings-view";
import { presentCanvasDemoReadings, PUBLIC_CANVAS_DEMO_PATH } from "@/lib/demo/canvas-demo";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import {
  looksLikeTreeWalk,
  productDistanceReading,
  storedServiceDistanceFromUnknown,
} from "@/lib/readings/service-distance";
import {
  countDistanceBands,
  distanceBandForValue,
  treeStepsMeaning,
} from "@/lib/readings/distance-bands";
import {
  coerceNoAiUse,
  orderedFamilyTypeCounts,
  presentClassView,
  presentPersonReadings,
  presentThreeReadingsFromLti,
  taxonomyTypeLabel,
} from "@/lib/readings/three-readings";
import { readySkillsModel } from "@/lib/readings/v4-axes";
import {
  THREE_READING_TABS,
  threeReadingTabFromKey,
} from "@/lib/readings/three-readings-tabs";

const ROOT = join(__dirname, "../..");
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("stored service distances", () => {
  it("ignores app-side tree-mismatch and projectedPolicy.distance", () => {
    expect(
      storedServiceDistanceFromUnknown({
        projectedPolicy: { distance: 9.9, sequence: ["root"], steps: 1, excess: 2 },
      }),
    ).toBeNull();
    expect(
      looksLikeTreeWalk({
        distance: 9.9,
        sequence: ["root"],
        steps: 1,
        excess: 2,
      }),
    ).toBe(true);
    const treeOnly = storedServiceDistanceFromUnknown({
      uncertainty_tree: {
        distance: 0.4,
        excess: 0.8,
        steps: 2,
        sequence: ["root", "leaf"],
        learned: false,
      },
    });
    expect(treeOnly?.distances).toEqual([]);
    expect(treeOnly?.uncertainty_tree?.distance).toBe(0.4);
    expect(productDistanceReading(treeOnly).value).toBeNull();
    expect(productDistanceReading(treeOnly).uncertaintyTree?.distance).toBe(0.4);
  });

  it("prefers a professor reference embedding over the average", () => {
    const parsed = storedServiceDistanceFromUnknown({
      distance_result: {
        problem_id: "p1",
        model: "flowcfg-v2.2-learned-d96",
        distances: [
          {
            reference_id: "gen",
            reference_source: "generated",
            distance: 0.1,
            cosine_similarity: 0.9,
            l2_distance: 0.4,
          },
          {
            reference_id: "prof",
            reference_source: "professor",
            distance: 0.33,
            cosine_similarity: 0.67,
            l2_distance: 0.8,
          },
        ],
        average: { distance: 0.2, cosine_similarity: 0.8, l2_distance: 0.6 },
        uncertainty_tree: { distance: 1.1, excess: 2, steps: 2, sequence: ["a", "b"] },
      },
    });
    const reading = productDistanceReading(parsed);
    expect(reading.value).toBe(0.33);
    expect(reading.source).toBe("professor");
    expect(reading.status).toBe("ready");
    expect(reading.references).toHaveLength(2);
    expect(reading.average?.distance).toBe(0.2);
    expect(reading.uncertaintyTree?.distance).toBe(1.1);
  });

  it("marks generated-only reference embeddings as uncertain", () => {
    const reading = productDistanceReading(
      storedServiceDistanceFromUnknown({
        distanceResult: {
          distances: [
            {
              reference_id: "g",
              reference_source: "generated",
              distance: 0.5,
              cosine_similarity: 0.5,
              l2_distance: 1,
            },
          ],
          average: { distance: 0.5, cosine_similarity: 0.5, l2_distance: 1 },
        },
      }),
    );
    expect(reading.status).toBe("uncertain");
    expect(reading.source).toBe("average");
    expect(reading.value).toBe(0.5);
  });
});

describe("reference distance bands", () => {
  it("maps lower distance to closer labels and keeps numeric ranges secondary", () => {
    expect(distanceBandForValue(0)?.id).toBe("very-close");
    expect(distanceBandForValue(0.25)?.id).toBe("close");
    expect(distanceBandForValue(0.49)?.label).toBe("Close");
    expect(distanceBandForValue(0.5)?.label).toBe("Near");
    expect(distanceBandForValue(1)?.label).toBe("Further");
    expect(distanceBandForValue(1.5)?.label).toBe("Far");
    expect(treeStepsMeaning(1)).toBe("Short path");
    expect(treeStepsMeaning(2)).toBe("Typical path");
    expect(treeStepsMeaning(5)).toBe("Longer path");
    const bins = countDistanceBands([0.1, 0.4, 0.6, 0.9, 1.2, 2]);
    expect(bins.map((row) => row.id)).toEqual([
      "very-close",
      "close",
      "near",
      "mid-range",
      "further",
      "far",
    ]);
    expect(bins.map((row) => row.count)).toEqual([1, 1, 1, 1, 1, 1]);
  });
});

describe("three readings view", () => {
  it("renders stored reference embeddings and uncertainty tree, never solutions copy", () => {
    const html = renderToStaticMarkup(
      createElement(ThreeReadingsView, { model: presentCanvasDemoReadings() }),
    );
    expect(html).toContain("data-three-readings");
    expect(html).toContain("data-three-readings-class");
    expect(html).toContain("Reference");
    expect(html).toContain("Cosine proximity to the reference path, and Uncertainty reduction.");
    expect(html).toContain("Distance to the reference embeddings");
    expect(html).toContain("Uncertainty reduction");
    expect(html).not.toContain("data-three-readings-class-summary");
    expect(html).not.toContain("data-three-readings-simulated");
    expect(html).not.toContain("Engine:");
    expect(html).toContain("Skills");
    expect(html).toContain("AI use");
    expect(html).toContain("Skills Model");
    expect(html).toContain("Mental Model Maturity");
    expect(html).toContain("Unlocked at 3+ sessions");
    expect(html).toContain("data-skills-model-unlock");
    expect(html).toContain("Very close");
    expect(html).toContain("0.00 to 0.25");
    expect(html).toContain("data-ai-use-groups");
    expect(html).toContain("data-ai-use-group=\"content\"");
    expect(html).toContain("data-ai-use-group=\"agency\"");
    expect(html).toContain("data-ai-use-group=\"critique\"");
    expect(html).toContain("What role AI played in the work");
    expect(html).not.toContain("Recognised taxonomies");
    expect(html).not.toContain("data-three-readings-family=\"dreyfus\"");
    expect(html).not.toContain("data-three-readings-family=\"dok\"");
    expect(html).not.toContain("data-three-readings-open-person");
    expect(html).not.toContain("Ada (simulated)");
    expect(html).not.toMatch(/reference solutions?/i);
    expect(html).not.toMatch(/closeness to the reference/i);
    expect(html).not.toMatch(/skills embeddings model/i);
    expect(html).not.toMatch(/tree-mismatch/i);
    expect(html).not.toMatch(/projectedPolicy/i);
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("\u2014");
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-label="Group readings"');
    expect(html).toContain('data-three-readings-tab="reference"');
    expect(html).toContain('data-three-readings-tab="work"');
    expect(html).toContain('data-three-readings-tab="ai"');
    expect(html).toContain('data-three-readings-tabpanel="reference"');
    expect(html).toContain('data-three-readings-tabpanel="work"');
    expect(html).toContain('data-three-readings-tabpanel="ai"');
    expect(html).toContain('data-three-readings-tab-icon="reference"');
    expect(html).toContain('data-three-readings-tab-icon="work"');
    expect(html).toContain('data-three-readings-tab-icon="ai"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toMatch(/aria-selected="true"/);
    expect((html.match(/role="tab"/g) ?? []).length).toBe(4);
    expect(html).toContain('data-three-readings-tab="maturity"');
  });

  it("cycles group reading tabs from keyboard keys", () => {
    expect(THREE_READING_TABS.map((tab) => tab.id)).toEqual(["reference", "maturity", "ai", "work"]);
    expect(threeReadingTabFromKey("reference", "ArrowRight")).toBe("maturity");
    expect(threeReadingTabFromKey("maturity", "ArrowRight")).toBe("ai");
    expect(threeReadingTabFromKey("ai", "ArrowRight")).toBe("work");
    expect(threeReadingTabFromKey("work", "ArrowRight")).toBe("reference");
    expect(threeReadingTabFromKey("reference", "ArrowLeft")).toBe("work");
    expect(threeReadingTabFromKey("work", "Home")).toBe("reference");
    expect(threeReadingTabFromKey("reference", "End")).toBe("work");
    expect(threeReadingTabFromKey("work", "Enter")).toBeNull();
  });

  it("uses stored LTI service distances for product readings", () => {
    const model = presentThreeReadingsFromLti(sampleLtiActivityResults(), "ada");
    const ada = model.people.find((row) => row.displayName === "Ada Lovelace");
    expect(ada?.distance.value).toBe(0.42);
    expect(ada?.distance.source).toBe("professor");
    expect(ada?.distance.uncertaintyTree?.distance).toBe(0.61);
    const bev = model.people.find((row) => row.displayName.includes("bev"));
    expect(bev?.distance.status).toBe("uncertain");
    const html = renderToStaticMarkup(
      createElement(LtiActivityResultsView, { model: sampleLtiActivityResults() }),
    );
    expect(html).toContain("data-three-readings-class");
    expect(model.title).toBe("Limits and continuity");
    expect(presentThreeReadingsFromLti({ ...sampleLtiActivityResults(), protocolName: "" }).title).toBe(
      "Readings",
    );
    expect(model.engineName).toBe("v3 proof-of-work embeddings");
    expect(html).not.toContain("Engine:");
    expect(html).not.toContain("data-three-readings-class-summary");
    expect(html).toContain("data-three-readings-reference-embeddings");
    expect(html).toContain("data-three-readings-uncertainty-tree");
    expect(html).toContain("data-readings-distance-histogram");
    expect(html).not.toContain("data-three-readings-open-person");
    expect(html).toContain("data-hosted-results-open-person");
    expect(html).toContain("data-hosted-results-person-switch");
    expect(html).not.toContain("data-hosted-results-people");
    expect(html).not.toContain("Everyone on this activity");
    expect(html).toContain("data-distance-band=\"close\"");
    expect(html).toContain("Path distance");
    expect(html).toContain("Extra path cost");
  });

  it("ships an always-working Canvas demo path", () => {
    expect(PUBLIC_CANVAS_DEMO_PATH).toBe("/demo/canvas");
    expect(read("app/demo/canvas/page.tsx")).toContain('redirect(PUBLIC_DEMO_HUB_PATH)');
    expect(read("app/demo/page.tsx")).toContain("DemoHub");
    expect(read("app/demo/moodle/page.tsx")).toContain("presentDemoJourneyReadings");
    expect(read("components/lti/lti-deep-link-intro.tsx")).toContain("PUBLIC_CANVAS_DEMO_HREF");
    expect(read("components/lti/lti-deep-link-intro.tsx")).toContain("PUBLIC_MOODLE_DEMO_HREF");
    expect(read("lib/readings/service-distance.ts")).toContain("Never compute tree-mismatch");
    expect(read("lib/readings/service-distance.ts")).not.toMatch(/reference solutions/i);
    expect(read("components/readings/three-readings-view.tsx")).not.toMatch(/reference solutions?/i);
    expect(read("lib/readings/stored-session-readings.ts")).toContain("Never computes tree-mismatch");
    expect(read("lib/lti/activity-results-load.ts")).toContain("storedReadingsBySessionEmbeddingId");
    expect(read("lib/lti/activity-results-load.ts")).not.toContain("classDriftSeriesFromObservations");
    expect(read("lib/lti/activity-results-load.ts")).not.toContain("ROOKMERE_CLASS_DRIFT_SERIES");
    expect(read("lib/lti/activity-cohort.ts")).not.toContain("LTI_TEACHER_TABS");
    expect(read("lib/demo/public-region.ts")).toContain("storedReadingsBySessionEmbeddingId");
    expect(read("proxy.ts")).toContain('"/demo/"');
    expect(read("app/results/[token]/people/[externalUserId]/page.tsx")).not.toContain("redirect");
    expect(read("app/results/[token]/people/[externalUserId]/page.tsx")).toContain(
      "HostedPersonResultsPage",
    );
    expect(read("app/lti/results/[token]/people/[externalUserId]/page.tsx")).toContain(
      "HostedPersonResultsPage",
    );
    expect(read("lib/lti/session.ts")).toContain("hostedResultsPersonPath");
    expect(read("lib/session-v3-embedding-jobs.ts")).not.toContain("|| text(flowRow?.id)");
  });

  it("aggregates stored distances at class level and does not pick a person", () => {
    const model = presentCanvasDemoReadings();
    expect(model.classView.reference.sessionCount).toBe(3);
    expect(model.classView.reference.storedDistanceCount).toBe(2);
    expect(model.classView.reference.professorCount).toBe(1);
    expect(model.classView.reference.medianDistance).toBeCloseTo(0.412);
    expect(model.classView.reference.medianTreeDistance).toBe(0.4);
    expect(
      model.classView.workDevelops.find((row) => row.id === "solo")?.types.map((row) => row.id).sort(),
    ).toEqual(["multistructural", "relational"]);
    expect(model.engineName).toBe("v3 proof-of-work embeddings");
    const emptyHtml = renderToStaticMarkup(
      createElement(ThreeReadingsView, {
        model: {
          ...model,
          people: [],
          classView: presentClassView([]),
        },
      }),
    );
    expect(emptyHtml).toContain("Not yet");
  });

  it("reports no AI helper across Reading 3 when critique is none", () => {
    const person = presentPersonReadings({
      id: "s1",
      displayName: "Learner",
      aiUseTaxonomies: [
        {
          id: "content",
          types: [
            { id: "recall", score: 0.4, confidence: 0.3, uncertain: true },
            { id: "operate", score: 0.2, confidence: 0.2, uncertain: true },
          ],
        },
        {
          id: "agency",
          types: [
            { id: "mid", score: 0.5, confidence: 0.3, uncertain: true },
            { id: "pre", score: 0.2, confidence: 0.2, uncertain: true },
          ],
        },
        {
          id: "critique",
          types: [
            { id: "none", score: 0.8, confidence: 0.7, uncertain: false },
            { id: "skim", score: 0.1, confidence: 0.2, uncertain: true },
          ],
        },
      ],
    });
    expect(person.aiUse.map((row) => row.nearest?.id)).toEqual(["none", "none", "none"]);
    expect(person.aiUse.every((row) => row.uncertain === false)).toBe(true);
    const classView = presentClassView([person, person, person]);
    expect(classView.aiUse.every((row) => row.types.every((type) => type.id === "none"))).toBe(true);
    expect(classView.aiUse.every((row) => row.uncertainCount === 0)).toBe(true);
    const coerced = coerceNoAiUse(person.aiUse);
    expect(coerced.find((row) => row.id === "content")?.nearest?.label).toBe("No AI helper");
  });

  it("labels Webb DOK recall separately from AI-use recall helper", () => {
    const dokRecall = {
      id: "dok",
      types: [{ id: "recall", score: 0.82, confidence: 0.74, uncertain: false }],
    };
    const person = presentPersonReadings({
      id: "s1",
      displayName: "Learner",
      sessionCount: 3,
      taxonomies: [dokRecall],
      aiUseTaxonomies: [
        {
          id: "content",
          types: [{ id: "recall", score: 0.8, confidence: 0.72, uncertain: false }],
        },
        {
          id: "agency",
          types: [{ id: "mid", score: 0.7, confidence: 0.66, uncertain: false }],
        },
        {
          id: "critique",
          types: [{ id: "verify", score: 0.64, confidence: 0.6, uncertain: false }],
        },
      ],
      skillsModel: readySkillsModel(3, [dokRecall]),
    });
    expect(person.workDevelops.find((row) => row.id === "dok")?.nearest?.label).toBe("Recall");
    expect(person.aiUse.find((row) => row.id === "content")?.nearest?.label).toBe("Recall helper");
    expect(taxonomyTypeLabel("recall", "dok")).toBe("Recall");
    expect(taxonomyTypeLabel("recall", "content")).toBe("Recall helper");
    const classView = presentClassView([person]);
    const dok = classView.skillsModel.families.find((row) => row.id === "dok");
    expect(dok).toBeTruthy();
    expect(orderedFamilyTypeCounts(dok!).find((row) => row.id === "recall")?.label).toBe("Recall");
    expect(orderedFamilyTypeCounts(dok!).map((row) => row.label)).not.toContain("Recall helper");
  });

  it("does not list an uncertain skill type as the class reading", () => {
    const person = presentPersonReadings({
      id: "s1",
      displayName: "Learner",
      taxonomies: [
        {
          id: "solo",
          types: [{ id: "relational", score: 0.3, confidence: 0.2, uncertain: true }],
        },
      ],
    });
    const classView = presentClassView([person, person, person]);
    const solo = classView.workDevelops.find((row) => row.id === "solo");
    expect(solo?.types).toEqual([]);
    expect(solo?.uncertainCount).toBe(3);
  });
});
