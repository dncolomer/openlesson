import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { presentClassDriftView } from "@/lib/demo/class-drift";
import { ROOKMERE_ORGANIZATION_ID } from "@/lib/demo/rookmere-brand";
import { emptyWheelLtiActivityResults, sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import {
  classDriftSeriesFromObservations,
  groupLtiLearnerSessions,
  ltiCohortDataState,
  ltiCohortLowDataCopy,
  presentLtiTeacherRegionDetails,
  shouldAttachRookmereClassIllustration,
} from "@/lib/lti/activity-cohort";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";

const ISSUER = "https://school.brightspace.com";
const ORG = "org-1";

function learner(id: string, name: string) {
  return { identity: `lti:${ISSUER}:${id}`, displayName: name };
}

describe("LTI class-drift series from observations", () => {
  it("returns empty or low-data when the cohort is too small", () => {
    expect(ltiCohortDataState(0, 0)).toBe("empty");
    expect(ltiCohortDataState(2, 12)).toBe("low");
    expect(ltiCohortLowDataCopy("low")).toMatch(/Too few learners/);
    const one = classDriftSeriesFromObservations({
      learners: [learner("ada", "Ada")],
      observations: [
        {
          identity: `lti:${ISSUER}:ada`,
          createdAt: "2026-09-01T00:00:00.000Z",
          unsysDistance: 0.2,
        },
      ],
    });
    expect(one.dataState).toBe("low");
    expect(one.series).toBeNull();
  });

  it("measures unsigned distance from the weekly class mean and flags two periods above the band", () => {
    const learners = [learner("a", "A"), learner("b", "B"), learner("c", "C")];
    const observations = ["a", "b", "c"].flatMap((id, index) => [
      {
        identity: `lti:${ISSUER}:${id}`,
        createdAt: "2026-09-01T00:00:00.000Z",
        unsysDistance: 0.2,
      },
      {
        identity: `lti:${ISSUER}:${id}`,
        createdAt: "2026-09-10T00:00:00.000Z",
        unsysDistance: id === "c" ? 0.9 : 0.21 + index * 0.01,
      },
      {
        identity: `lti:${ISSUER}:${id}`,
        createdAt: "2026-09-18T00:00:00.000Z",
        unsysDistance: id === "c" ? 1.1 : 0.22,
      },
    ]);
    const built = classDriftSeriesFromObservations({ learners, observations });
    expect(built.dataState).toBe("ready");
    expect(built.series?.weekCount).toBeGreaterThanOrEqual(2);
    expect(built.series?.midterm).toBeNull();
    expect(built.series?.students).toHaveLength(3);
    const view = presentClassDriftView({ series: built.series! });
    expect(view.midterm).toBeNull();
    const flagged = view.students.filter((row) => row.role === "flagged");
    expect(flagged.map((row) => row.label)).toEqual(["C"]);
  });

  it("uses embedding L2 to the class centroid when vectors are present", () => {
    const learners = [learner("a", "A"), learner("b", "B"), learner("c", "C")];
    const observations = ["a", "b", "c"].flatMap((id) => [
      {
        identity: `lti:${ISSUER}:${id}`,
        createdAt: "2026-09-01T00:00:00.000Z",
        unsysDistance: 0.5,
        vector: id === "c" ? [1, 0] : [0, 0],
      },
      {
        identity: `lti:${ISSUER}:${id}`,
        createdAt: "2026-09-10T00:00:00.000Z",
        unsysDistance: 0.5,
        vector: id === "c" ? [1, 0] : [0, 0],
      },
    ]);
    const built = classDriftSeriesFromObservations({ learners, observations });
    const c = built.series?.students.find((row) => row.id.endsWith(":c"));
    const a = built.series?.students.find((row) => row.id.endsWith(":a"));
    expect(c?.distances[0]).toBeGreaterThan(a?.distances[0] ?? 0);
  });
});

describe("Rookmere illustration flag", () => {
  it("attaches a demo illustration only for Rookmere when the real cohort is small", () => {
    expect(
      shouldAttachRookmereClassIllustration({
        organizationId: ROOKMERE_ORGANIZATION_ID,
        learnerCount: 2,
      }),
    ).toBe(true);
    expect(
      shouldAttachRookmereClassIllustration({
        organizationId: ROOKMERE_ORGANIZATION_ID,
        learnerCount: 8,
      }),
    ).toBe(false);
    expect(
      shouldAttachRookmereClassIllustration({
        organizationId: ORG,
        learnerCount: 1,
      }),
    ).toBe(false);
  });
});

describe("LTI teacher region payload", () => {
  it("drops other-org learners and embeddings from the visual payload", () => {
    const details: KnowledgeRegionDetails = {
      id: "reg",
      name: "Activity region",
      description: null,
      createdAt: "2026-09-01T00:00:00Z",
      subjectCount: 2,
      flows: [],
      strategies: [],
      samplesPerStrategy: 0,
      simulatedCount: 1,
      cohortCount: 1,
      analysisCount: 0,
      realSessionCount: 1,
      clusters: [],
      aiUseClusters: [],
      regionPath: "/x",
      regions: [],
      embeddings: [
        {
          id: "sim",
          identity: "Explore-heavy 1",
          vector: [0.1, 0.2, 0.3],
          raw: { unsys_distance: 0.1 },
          created_at: "2026-09-01T00:00:00Z",
        },
        {
          id: "human",
          identity: `lti:${ISSUER}:ada`,
          vector: [0.4, 0.5, 0.6],
          raw: { unsys_distance: 0.2 },
          created_at: "2026-09-02T00:00:00Z",
        },
      ],
      samples: [
        {
          id: "sim",
          identity: "Explore-heavy 1",
          origin: "simulated",
          pointKind: "simulated",
          flow_id: "f1",
          run_id: "r1",
          source: null,
          clusterId: null,
          strategyId: null,
          strategyName: "Explore-heavy",
          embedding: {
            id: "sim",
            identity: "Explore-heavy 1",
            vector: [0.1, 0.2, 0.3],
            raw: { unsys_distance: 0.1 },
            created_at: "2026-09-01T00:00:00Z",
          },
        },
        {
          id: "human",
          identity: `lti:${ISSUER}:ada`,
          origin: "human",
          pointKind: "analysis",
          flow_id: "f1",
          run_id: "r2",
          source: null,
          clusterId: null,
          strategyId: null,
          strategyName: null,
          embedding: {
            id: "human",
            identity: `lti:${ISSUER}:ada`,
            vector: [0.4, 0.5, 0.6],
            raw: { unsys_distance: 0.2 },
            created_at: "2026-09-02T00:00:00Z",
          },
        },
        {
          id: "other",
          identity: "lti:https://other.school:zoe",
          origin: "human",
          pointKind: "analysis",
          flow_id: "f1",
          run_id: "r3",
          source: null,
          clusterId: null,
          strategyId: null,
          strategyName: null,
          embedding: {
            id: "other",
            identity: "lti:https://other.school:zoe",
            vector: [0.9, 0.9, 0.9],
            raw: { unsys_distance: 0.9 },
            created_at: "2026-09-02T00:00:00Z",
          },
        },
      ],
    };
    const visual = presentLtiTeacherRegionDetails({
      details,
      regionPath: "/lti/results/tok",
      issuer: ISSUER,
      organizationId: ORG,
      instructorIdentities: [],
      learners: [
        {
          identity: `lti:${ISSUER}:ada`,
          lmsUserId: "ada",
          displayName: "Ada Lovelace",
          sessionCount: 1,
          latestDistance: 0.2,
          averageDistance: 0.2,
          nearestClusterId: null,
          nearestClusterName: null,
          lastActivityAt: "2026-09-02T00:00:00Z",
        },
      ],
      classDrift: null,
    });
    expect(visual.embeddings).toEqual([]);
    expect(visual.regions).toEqual([]);
    expect(visual.samples.some((row) => row.identity === "Ada Lovelace")).toBe(true);
    expect(visual.samples.some((row) => String(row.identity).includes("zoe"))).toBe(false);
    expect(JSON.stringify(visual)).not.toMatch(/0\.4,0\.5,0\.6/);
    expect(groupLtiLearnerSessions(
      [
        {
          id: "s1",
          identity: `lti:${ISSUER}:ada`,
          organizationId: ORG,
          createdAt: "2026-09-01T00:00:00Z",
          startedAt: null,
          endedAt: null,
        },
        {
          id: "s2",
          identity: "lti:https://other.school:zoe",
          organizationId: "other",
          createdAt: "2026-09-01T00:00:00Z",
          startedAt: null,
          endedAt: null,
        },
      ],
      [`lti:${ISSUER}:ada`],
    )[`lti:${ISSUER}:ada`]).toHaveLength(1);
  });
});

describe("LTI teacher results copy", () => {
  it("renders class tabs without banned product words", () => {
    const html =
      renderToStaticMarkup(
        createElement(LtiActivityResultsView, { model: sampleLtiActivityResults() }),
      ) +
      renderToStaticMarkup(
        createElement(LtiActivityResultsView, {
          model: emptyWheelLtiActivityResults(),
          initialTab: "learners",
        }),
      );
    expect(html).toContain("Uncertain Systems");
    expect(html).toContain("Three readings");
    expect(html).toContain("Preview as a learner");
    expect(html).toContain("data-three-readings");
    expect(html).toContain("data-three-readings-class");
    expect(html).not.toContain("data-three-readings-open-person");
    expect(html).not.toContain("Engine:");
    expect(html).not.toContain("data-three-readings-class-summary");
    expect(html).toContain("Distance to the reference embeddings");
    expect(html).toContain("Uncertainty reduction");
    expect(html).toContain("Skills");
    expect(html).toContain("AI use");
    expect(html).not.toMatch(/reference solutions/i);
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(/\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i);
  });
});
