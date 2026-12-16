/**
 * Filmable Moodle and Canvas LMS professor-journey fixtures.
 * Catalog problem, read-only tree, and labelled simulated student runs.
 * No live embeddings call. No production database write.
 */

import { exampleAuthorUnsysModel } from "@/lib/author-unsys-model";
import {
  presentClassView,
  presentPersonReadings,
  V3_PROOF_OF_WORK_EMBEDDINGS_ENGINE,
  type ThreeReadingsModel,
} from "@/lib/readings/three-readings";
import { PROFESSOR_JOURNEY_STEPS } from "@/lib/lti/professor-journey";
import type { StoredServiceDistanceResult } from "@/lib/readings/service-distance";
import type { StoredTaxonomyReading } from "@/lib/readings/stored-taxonomies";
import { ROOKMERE_PI201_DEMO_TOKEN, ROOKMERE_PI201_PROBLEM } from "@/lib/demo/rookmere-brand";
import type { SessionBranchModel } from "@/lib/session-branch-model";

export type LmsJourneyKind = "moodle" | "canvas";

export const PUBLIC_MOODLE_DEMO_PATH = "/demo/moodle";
export const PUBLIC_MOODLE_DEMO_HREF = "https://www.uncertain.systems/demo/moodle";
export const PUBLIC_CANVAS_DEMO_PATH = "/demo/canvas";
export const PUBLIC_CANVAS_DEMO_HREF = "https://www.uncertain.systems/demo/canvas";

/** Hosted Moodle always-on default protocol token (unsys-moodle railway seed). */
export const MOODLE_DEMO_FLOW_TOKEN = "moodle-sandbox-4e62229d1c6e";
/** Universidade Aberta course default protocol token. */
export const UAB_DEMO_FLOW_TOKEN = "d3ce18d4da8cd36fe639710231ce3d97";

const DEMO_FLOW_TOKENS = new Set(
  [ROOKMERE_PI201_DEMO_TOKEN, MOODLE_DEMO_FLOW_TOKEN, UAB_DEMO_FLOW_TOKEN].map((row) =>
    row.trim().toLowerCase(),
  ),
);

export const LMS_DEMO_CATALOG_PROBLEM_ID = "rprob_mock_ready";
export const LMS_DEMO_CATALOG_TITLE = "PI-201 · P(sick | +)";
export const LMS_DEMO_CATALOG_STATEMENT = ROOKMERE_PI201_PROBLEM;
export const LMS_DEMO_REFERENCE_SOURCE = "professor" as const;
export const LMS_DEMO_LABELLED_COUNT = 3;

export const LMS_DEMO_CATALOG_PROBLEM = {
  id: LMS_DEMO_CATALOG_PROBLEM_ID,
  name: LMS_DEMO_CATALOG_TITLE,
  challenge: LMS_DEMO_CATALOG_STATEMENT,
  referenceSource: LMS_DEMO_REFERENCE_SOURCE,
  treeReady: true,
  labelledCount: LMS_DEMO_LABELLED_COUNT,
} as const;

export type DemoStudentRun = {
  id: string;
  displayName: string;
  note: string;
};

export const LMS_DEMO_STUDENT_RUNS: readonly DemoStudentRun[] = [
  {
    id: "sim-ada",
    displayName: "Ada (simulated)",
    note: "Counted 1,000 people, then put the positives together.",
  },
  {
    id: "sim-bev",
    displayName: "Bev (simulated)",
    note: "Started from the detection rate and asked what a positive result changes.",
  },
  {
    id: "sim-cam",
    displayName: "Cam (simulated)",
    note: "Opened the canvas and has not finished a session yet.",
  },
];

export function isDemoJourneyToken(value: unknown): boolean {
  return DEMO_FLOW_TOKENS.has(String(value || "").trim().toLowerCase());
}

export function demoJourneyTree(): SessionBranchModel {
  return exampleAuthorUnsysModel("P(sick | +)");
}

function professorDistance(problemId: string): StoredServiceDistanceResult {
  return {
    problem_id: problemId,
    model: "flowcfg-v2.2-learned-d96",
    model_version: null,
    distances: [
      {
        reference_id: "ref-professor",
        reference_source: "professor",
        distance: 0.214,
        cosine_similarity: 0.786,
        l2_distance: 0.655,
      },
    ],
    average: { distance: 0.214, cosine_similarity: 0.786, l2_distance: 0.655 },
    uncertainty_tree: {
      distance: 0.4,
      excess: 0.8,
      steps: 2,
      sequence: ["root", "leaf"],
      cheapest_step_frac: 0.8,
      unique_frac: 1,
    },
  };
}

function generatedDistance(problemId: string): StoredServiceDistanceResult {
  return {
    problem_id: problemId,
    model: "flowcfg-v2.2-learned-d96",
    model_version: null,
    distances: [
      {
        reference_id: "ref-generated",
        reference_source: "generated",
        distance: 0.61,
        cosine_similarity: 0.39,
        l2_distance: 1.104,
      },
    ],
    average: { distance: 0.61, cosine_similarity: 0.39, l2_distance: 1.104 },
    uncertainty_tree: null,
  };
}

function workDevelops(solo: string, bloom: string, dok: string, dreyfus: string): StoredTaxonomyReading[] {
  return [
    { id: "solo", types: [{ id: solo, score: 0.82, confidence: 0.78, uncertain: false }] },
    { id: "bloom", types: [{ id: bloom, score: 0.74, confidence: 0.7, uncertain: false }] },
    { id: "dok", types: [{ id: dok, score: 0.66, confidence: 0.64, uncertain: false }] },
    { id: "dreyfus", types: [{ id: dreyfus, score: 0.58, confidence: 0.55, uncertain: false }] },
  ];
}

function aiUse(content: string, agency: string, critique: string): StoredTaxonomyReading[] {
  return [
    { id: "content", types: [{ id: content, score: 0.71, confidence: 0.68, uncertain: false }] },
    { id: "agency", types: [{ id: agency, score: 0.63, confidence: 0.6, uncertain: false }] },
    { id: "critique", types: [{ id: critique, score: 0.54, confidence: 0.52, uncertain: false }] },
  ];
}

export function presentDemoJourneyReadings(input?: {
  selectedId?: string | null;
  lms?: LmsJourneyKind;
  title?: string;
}): ThreeReadingsModel {
  const problemId = LMS_DEMO_CATALOG_PROBLEM_ID;
  const people = [
    presentPersonReadings({
      id: "sim-ada",
      displayName: "Ada (simulated)",
      origin: "simulated",
      lastActivityAt: "2026-12-01T14:00:00.000Z",
      sessionCount: 2,
      distanceResult: professorDistance(problemId),
      taxonomies: workDevelops("relational", "analyse", "strategic_thinking", "competent"),
      aiUseTaxonomies: aiUse("operate", "mid", "verify"),
    }),
    presentPersonReadings({
      id: "sim-bev",
      displayName: "Bev (simulated)",
      origin: "simulated",
      lastActivityAt: "2026-12-01T09:12:00.000Z",
      sessionCount: 1,
      distanceResult: generatedDistance(problemId),
      taxonomies: workDevelops("multistructural", "apply", "skills_and_concepts", "advanced_beginner"),
      aiUseTaxonomies: aiUse("outsource", "pre", "skim"),
    }),
    presentPersonReadings({
      id: "sim-cam",
      displayName: "Cam (simulated)",
      origin: "simulated",
      lastActivityAt: null,
      sessionCount: 0,
    }),
  ];
  const wanted = String(input?.selectedId || "").trim();
  const selected =
    people.find((row) => row.id === wanted || row.displayName === wanted)?.id ?? people[0]?.id ?? null;
  const lms = input?.lms === "moodle" ? "moodle" : "canvas";
  return {
    title: String(input?.title || "").trim() || LMS_DEMO_CATALOG_TITLE,
    subtitle: lms === "moodle" ? "Simulated Moodle demo" : "Simulated Canvas demo",
    previewHref: null,
    people,
    selectedId: selected,
    simulated: true,
    engineName: V3_PROOF_OF_WORK_EMBEDDINGS_ENGINE,
    classView: presentClassView(people),
  };
}

export function overlayDemoJourneyReadings(
  token: string | null | undefined,
  live: ThreeReadingsModel,
): ThreeReadingsModel {
  if (!isDemoJourneyToken(token)) return live;
  if (live.classView.reference.storedDistanceCount > 0) return live;
  const raw = String(token || "").trim().toLowerCase();
  const lms: LmsJourneyKind = raw === UAB_DEMO_FLOW_TOKEN.toLowerCase() || raw === MOODLE_DEMO_FLOW_TOKEN.toLowerCase()
    ? "moodle"
    : "canvas";
  return presentDemoJourneyReadings({
    title: live.title,
    selectedId: live.selectedId,
    lms,
  });
}

export const LMS_JOURNEY_FILM_STEPS = PROFESSOR_JOURNEY_STEPS;

export function lmsJourneyChrome(lms: LmsJourneyKind): {
  lmsLabel: string;
  courseLabel: string;
  addActivityHint: string;
} {
  if (lms === "moodle") {
    return {
      lmsLabel: "Moodle demo",
      courseLabel: "University of Rookmere · PI-201 Probability and Inference",
      addActivityHint:
        "Turn on Edit mode, then Add an activity or resource, and pick Uncertain Systems.",
    };
  }
  return {
    lmsLabel: "Canvas LMS sandbox",
    courseLabel: "University of Rookmere · PI-201 Probability and Inference",
    addActivityHint:
      "In the course, add an assignment, set submission type to External Tool, and pick Uncertain Systems.",
  };
}
