import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { LtiClassMapPanel } from "@/components/lti/lti-class-map-panel";
import { LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import {
  classMapHasData,
  classMapNameForActivity,
  emptyLtiClassMapSpec,
  isLtiClassMapParentRow,
  LTI_CLASS_MAP_UNLINKED_MARKER,
  pickLtiActivityClassMap,
} from "@/lib/lti/activity-class-map";
import { LTI_TEACHER_TABS } from "@/lib/lti/activity-cohort";
import { ROOKMERE_ORGANIZATION_ID } from "@/lib/demo/rookmere-brand";
import {
  planRookmereClassMapCleanup,
  ROOKMERE_DEMO_TAG,
  stripRookmereDemoTag,
} from "@/lib/lti/rookmere-class-map-cleanup";
import { FLOW_EMBEDDING_DIM, FLOW_EMBEDDING_MODEL_ID } from "@/lib/flow-embedding";

describe("lti one class map per activity", () => {
  it("names the map from the activity title and builds an empty parent spec", () => {
    expect(classMapNameForActivity("Bayes")).toBe("Bayes class map");
    const spec = emptyLtiClassMapSpec("Bayes class map");
    expect(spec.embedding_model_id).toBe(FLOW_EMBEDDING_MODEL_ID);
    expect(spec.centroid).toHaveLength(FLOW_EMBEDDING_DIM);
    expect(spec.subject_count).toBeGreaterThanOrEqual(1);
  });

  it("picks one parent region and ignores clusters and unlinked extras", () => {
    const keep = pickLtiActivityClassMap([
      {
        id: "cluster",
        name: "Bayes class map · Methodical",
        description: "region-simulation-cluster:information-seeking",
        created_at: "2026-01-01T00:00:00Z",
        subject_count: 12,
      },
      {
        id: "older",
        name: "Old region",
        description: "scratch",
        created_at: "2026-01-01T00:00:00Z",
        subject_count: 1,
      },
      {
        id: "keep",
        name: "Bayes class map",
        description: "lti-activity-class-map",
        created_at: "2026-02-01T00:00:00Z",
        subject_count: 3,
      },
      {
        id: "unlinked",
        name: "Extra",
        description: LTI_CLASS_MAP_UNLINKED_MARKER,
        created_at: "2026-01-01T00:00:00Z",
        subject_count: 9,
      },
    ]);
    expect(keep?.id).toBe("keep");
    expect(isLtiClassMapParentRow({ description: "region-simulation-cluster:x" })).toBe(false);
  });

  it("shows empty-state copy or a compact contents summary, never a region add list", () => {
    expect(classMapHasData({ simulatedClass: false, aiUse: false, referenceSolution: false, realStudents: false })).toBe(
      false,
    );
    const empty = renderToStaticMarkup(
      createElement(LtiClassMapPanel, {
        contents: { simulatedClass: false, aiUse: false, referenceSolution: false, realStudents: false },
      }),
    );
    expect(empty).toContain("see data here as students start working through the activity");
    expect(empty).toContain("data-lti-class-map-empty");
    expect(empty).not.toMatch(/\bon the left\b/i);
    expect(empty).not.toMatch(/\bon the right\b/i);
    const filled = renderToStaticMarkup(
      createElement(LtiClassMapPanel, {
        contents: { simulatedClass: true, aiUse: true, referenceSolution: true, realStudents: false },
      }),
    );
    expect(filled).toContain("data-lti-class-map-summary");
    expect(filled).toContain("Simulated class:");
    expect(filled).toContain("will be added");
    expect(filled).toContain("Real students:");
    expect(filled).toContain("none yet");
    const picker = renderToStaticMarkup(createElement(LtiDeepLinkPicker));
    expect(picker).toContain("Optionally record a reference on the canvas");
    expect(picker).not.toContain("Add a simulated class first");
    expect(picker).toContain("Record your reference solution");
    expect(picker).toContain("This activity has one class map");
    expect(picker).not.toContain('value="region"');
    expect(LTI_TEACHER_TABS.find((tab) => tab.id === "map")?.label).toBe("Class map");
    const results = renderToStaticMarkup(
      createElement(LtiActivityResultsView, { model: sampleLtiActivityResults() }),
    );
    expect(results).toContain("Three readings");
    expect(results).toContain("Distance to the reference embeddings");
    expect(results).toContain("Uncertainty reduction");
    expect(results).toContain("Skills");
    expect(results).not.toMatch(/reference solutions/i);
  });
});

describe("Rookmere class map cleanup plan", () => {
  it("strips the leftover demo tag and unlinks extra parents without deletes", () => {
    const topic = `Bayes problem ${ROOKMERE_DEMO_TAG}`;
    expect(stripRookmereDemoTag(topic)).toBe("Bayes problem");
    const plan = planRookmereClassMapCleanup({
      flows: [
        {
          id: "flow-a",
          name: "Moodle sandbox demo",
          topic,
          organization_id: ROOKMERE_ORGANIZATION_ID,
        },
        {
          id: "flow-b",
          name: "Other",
          topic: "Clean",
          organization_id: ROOKMERE_ORGANIZATION_ID,
        },
      ],
      regions: [
        {
          id: "keep",
          name: "Moodle sandbox demo class map",
          description: "lti-activity-class-map",
          created_at: "2026-01-01T00:00:00Z",
          subject_count: 4,
          verify_flow_id: "flow-a",
        },
        {
          id: "extra",
          name: "Scratch region",
          description: "old",
          created_at: "2026-03-01T00:00:00Z",
          subject_count: 0,
          verify_flow_id: "flow-a",
        },
        {
          id: "cluster",
          name: "Moodle sandbox demo class map · Methodical",
          description: "region-simulation-cluster:information-seeking",
          created_at: "2026-01-02T00:00:00Z",
          subject_count: 6,
          verify_flow_id: "flow-a",
        },
        {
          id: "solo",
          name: "Other class map",
          description: "lti-activity-class-map",
          created_at: "2026-01-01T00:00:00Z",
          subject_count: 1,
          verify_flow_id: "flow-b",
        },
      ],
    });
    expect(plan.deleteRows).toEqual([]);
    expect(plan.topicUpdates).toEqual([
      {
        table: "verify_flows",
        id: "flow-a",
        name: "Moodle sandbox demo",
        fromTopic: topic,
        toTopic: "Bayes problem",
      },
    ]);
    expect(plan.keptRegions).toEqual(
      expect.arrayContaining([
        { flowId: "flow-a", regionId: "keep", name: "Moodle sandbox demo class map" },
        { flowId: "flow-b", regionId: "solo", name: "Other class map" },
      ]),
    );
    expect(plan.unlinkRegions).toEqual([
      expect.objectContaining({
        table: "knowledge_regions",
        id: "extra",
        verifyFlowId: "flow-a",
        keepRegionId: "keep",
      }),
    ]);
    expect(plan.unlinkRegions[0]?.toDescription).toContain(LTI_CLASS_MAP_UNLINKED_MARKER);
  });
});
