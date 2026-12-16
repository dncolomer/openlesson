import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseDemoTab,
  presentDemoAiUseSummary,
  presentDemoApproachesSummary,
  presentDemoLearnerPaths,
  presentDemoOverviewSummary,
  publicDemoRegionTitle,
} from "@/lib/demo/region-analytics";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";
import { ROOKMERE_CLASS_DRIFT_SERIES } from "@/lib/demo/rookmere-class-drift";

function fixtureDetails(): KnowledgeRegionDetails {
  return {
    id: "reg-1",
    name: "Demo · Birthday region (flows-4 Rookmere)",
    regionPath: "/demo/region/rookmere",
    description: "",
    flows: [{ id: "f1", name: "Flow 1" }],
    strategies: [
      { id: "balanced", name: "Balanced" },
      { id: "exploit", name: "Exploit-heavy" },
    ],
    samplesPerStrategy: 10,
    createdAt: "2026-09-01T00:00:00Z",
    simulatedCount: 2,
    cohortCount: 3,
    analysisCount: 0,
    subjectCount: 2,
    realSessionCount: 3,
    embeddings: [],
    regions: [],
    clusters: [
      {
        id: "balanced",
        name: "Balanced",
        strategyId: "balanced",
        strategyName: "Balanced",
        sampleCount: 10,
      },
      {
        id: "exploit",
        name: "Exploit-heavy",
        strategyId: "exploit",
        strategyName: "Exploit-heavy",
        sampleCount: 10,
      },
    ],
    aiUseClusters: [
      {
        id: "claude",
        name: "Claude Sonnet · step-by-step",
        strategyId: "claude",
        strategyName: "Claude Sonnet · step-by-step",
        sampleCount: 5,
      },
      {
        id: "gpt",
        name: "GPT Mini · hints",
        strategyId: "gpt",
        strategyName: "GPT Mini · hints",
        sampleCount: 5,
      },
    ],
    samples: [
      {
        id: "s-1",
        flow_id: "f1",
        origin: "human",
        run_id: null,
        source: "cohort",
        clusterId: null,
        pointKind: "cohort",
        strategyId: null,
        strategyName: null,
        identity: "Learner a1b2c3",
        nearestAiUseLabel: "Claude Sonnet · step-by-step",
        nearestAiUseDistance: 0.35,
        clusterDistances: [
          { clusterId: "balanced", label: "Balanced", group: "strategy", distance: 0.25 },
          { clusterId: "exploit", label: "Exploit-heavy", group: "strategy", distance: 1.4 },
          {
            clusterId: "claude",
            label: "Claude Sonnet · step-by-step",
            group: "ai_use",
            distance: 0.35,
          },
        ],
        embedding: {
          id: "e1",
          flow_id: "f1",
          created_at: "2026-09-08T10:00:00Z",
          vector: [0.2, 0.15, 0],
          raw: [0.2, 0.15, 0],
        },
      },
      {
        id: "s-2",
        flow_id: "f1",
        origin: "human",
        run_id: null,
        source: "cohort",
        clusterId: null,
        pointKind: "cohort",
        strategyId: null,
        strategyName: null,
        identity: "Learner a1b2c3",
        nearestAiUseLabel: "GPT Mini · hints",
        nearestAiUseDistance: 0.68,
        clusterDistances: [
          { clusterId: "balanced", label: "Balanced", group: "strategy", distance: 1.2 },
          { clusterId: "exploit", label: "Exploit-heavy", group: "strategy", distance: 0.42 },
          { clusterId: "gpt", label: "GPT Mini · hints", group: "ai_use", distance: 0.68 },
        ],
        embedding: {
          id: "e2",
          flow_id: "f1",
          created_at: "2026-09-15T10:00:00Z",
          vector: [1.6, 0.1, 0],
          raw: [1.6, 0.1, 0],
        },
      },
      {
        id: "s-3",
        flow_id: "f1",
        origin: "human",
        run_id: null,
        source: "cohort",
        clusterId: null,
        pointKind: "cohort",
        strategyId: null,
        strategyName: null,
        identity: "Learner d4e5f6",
        nearestAiUseLabel: "Claude Sonnet · step-by-step",
        nearestAiUseDistance: 0.82,
        clusterDistances: [
          { clusterId: "balanced", label: "Balanced", group: "strategy", distance: 0.91 },
          { clusterId: "exploit", label: "Exploit-heavy", group: "strategy", distance: 1.6 },
          {
            clusterId: "claude",
            label: "Claude Sonnet · step-by-step",
            group: "ai_use",
            distance: 0.82,
          },
        ],
        embedding: {
          id: "e3",
          flow_id: "f1",
          created_at: "2026-09-16T10:00:00Z",
          vector: [0.7, 0.58, 0],
          raw: [0.7, 0.58, 0],
        },
      },
    ],
    classDrift: ROOKMERE_CLASS_DRIFT_SERIES,
  };
}

describe("public demo region analytics", () => {
  it("resolves demo tabs from query parameters while preserving legacy deep links", () => {
    expect(parseDemoTab({ hasClassDrift: true })).toBe("overview");
    expect(parseDemoTab({ view: "drift", hasClassDrift: true })).toBe("drift");
    expect(parseDemoTab({ view: "drift", hasClassDrift: false })).toBe("overview");
    expect(parseDemoTab({ view: "approaches" })).toBe("overview");
    expect(parseDemoTab({ view: "ai_use" })).toBe("ai_use");
    expect(parseDemoTab({ view: "ai-use" })).toBe("ai_use");
    expect(parseDemoTab({ view: "paths" })).toBe("paths");
    expect(parseDemoTab({ view: "map" })).toBe("map");
    expect(parseDemoTab({ space: "ai_use" })).toBe("ai_use");
    expect(parseDemoTab({ track: "path" })).toBe("paths");
    expect(parseDemoTab({ identity: "Learner a1b2c3" })).toBe("paths");
  });

  it("formats a clean public page title for Rookmere", () => {
    expect(
      publicDemoRegionTitle("/demo/region/rookmere", "Demo · Birthday region (flows-4 Rookmere)"),
    ).toBe("University of Rookmere · Class overview");
  });

  it("summarizes approaches, AI-use proximity, learner paths, and overview KPIs", () => {
    const details = fixtureDetails();
    const approaches = presentDemoApproachesSummary(details);
    expect(approaches.totalLearnerRuns).toBe(3);
    expect(approaches.rows[0]?.name).toBe("Balanced");
    expect(approaches.rows[0]?.learnerCount).toBe(2);
    expect(approaches.divergenceRows[0]?.identity).toBe("Learner d4e5f6");

    const aiUse = presentDemoAiUseSummary(details, 0.5);
    expect(aiUse.points).toHaveLength(3);
    expect(aiUse.withinCount).toBe(1);
    expect(aiUse.farCount).toBe(2);
    expect(aiUse.points[0]?.identity).toBe("Learner a1b2c3");
    expect(aiUse.points[0]?.withinThreshold).toBe(true);

    const paths = presentDemoLearnerPaths(details);
    expect(paths).toHaveLength(2);
    expect(paths[0]?.identity).toBe("Learner a1b2c3");
    expect(paths[0]?.steps).toHaveLength(2);
    expect(paths[0]?.steps[1]?.stepDelta).toBeGreaterThan(1);

    const overview = presentDemoOverviewSummary(details, 0.5);
    expect(overview.cohortCount).toBe(ROOKMERE_CLASS_DRIFT_SERIES.students.length);
    expect(overview.flaggedCount).toBeGreaterThan(0);
    expect(overview.approaches.rows).toHaveLength(2);
    expect(overview.aiUse.models).toHaveLength(2);
    expect(overview.driftView?.students.length).toBe(ROOKMERE_CLASS_DRIFT_SERIES.students.length);
  });

  it("keeps demo copy free of forbidden product terms", () => {
    const files = [
      "lib/demo/region-analytics.ts",
      "lib/demo/canvas-demo.ts",
      "lib/demo/lms-journey.ts",
      "lib/readings/three-readings.ts",
      "lib/readings/service-distance.ts",
      "components/demo/public-region-demo-dashboard.tsx",
      "components/demo/lms-journey-demo.tsx",
      "components/readings/three-readings-view.tsx",
      "app/demo/canvas/page.tsx",
      "app/demo/moodle/page.tsx",
    ];
    const forbidden = [
      /\bopenlesson\b/i,
      /\bskill\b/i,
      /\bscoring\b/i,
      /\bprofiling\b/i,
      /\blanded\b/i,
      /\banonymous\b/i,
      /\bfull privacy\b/i,
      /\bcheat/i,
      /\bproctor/i,
    ];
    for (const rel of files) {
      const content = readFileSync(resolve(process.cwd(), rel), "utf8");
      for (const pattern of forbidden) {
        expect(content, `${rel} matched ${pattern}`).not.toMatch(pattern);
      }
    }
  });
});
