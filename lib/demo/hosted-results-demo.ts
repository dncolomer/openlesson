/**
 * Labelled demo data for hosted results screens.
 * No launch cookie. No production read or write.
 */

import {
  distanceHistogram,
  emptyLtiActivityCohort,
  type LtiActivityLearnerRow,
  type LtiActivityPersonResultsModel,
  type LtiActivityPersonRun,
  type LtiActivityResultsModel,
} from "@/lib/lti/activity-results";
import type { HostedResultsDoor } from "@/lib/lti/session";
import type { StoredServiceDistanceResult } from "@/lib/readings/service-distance";
import type { StoredTaxonomyReading } from "@/lib/readings/stored-taxonomies";
import { presentPersonReadings } from "@/lib/readings/three-readings";
import {
  insufficientSkillsModel,
  mentalModelMaturityDefinition,
  mentalModelMaturityFromSolo,
  mentalModelValueBand,
  readySkillsModel,
  type MentalModelMaturityReading,
} from "@/lib/readings/v4-axes";

export const PUBLIC_RESULTS_DEMO_PATH = "/demo/results";
export const RESULTS_DEMO_TOKEN = "hosted-results-demo";
export const RESULTS_DEMO_PROTOCOL_NAME = "PI-201 · P(sick | +)";
export const RESULTS_DEMO_FEATURED_PERSON = "ada";

export function demoResultsGroupPath(door: HostedResultsDoor): string {
  return `${PUBLIC_RESULTS_DEMO_PATH}/${door}`;
}

export function demoResultsPersonPath(door: HostedResultsDoor, externalUserId: string): string {
  return `${demoResultsGroupPath(door)}/people/${encodeURIComponent(String(externalUserId || "").trim())}`;
}

function work(
  solo: string,
  bloom: string,
  dok: string,
  dreyfus: string,
): StoredTaxonomyReading[] {
  return [
    { id: "solo", types: [{ id: solo, score: 0.84, confidence: 0.8, uncertain: false }] },
    { id: "bloom", types: [{ id: bloom, score: 0.76, confidence: 0.72, uncertain: false }] },
    { id: "dok", types: [{ id: dok, score: 0.7, confidence: 0.66, uncertain: false }] },
    { id: "dreyfus", types: [{ id: dreyfus, score: 0.62, confidence: 0.58, uncertain: false }] },
  ];
}

function ai(content: string, agency: string, critique: string): StoredTaxonomyReading[] {
  return [
    { id: "content", types: [{ id: content, score: 0.78, confidence: 0.74, uncertain: false }] },
    { id: "agency", types: [{ id: agency, score: 0.7, confidence: 0.66, uncertain: false }] },
    { id: "critique", types: [{ id: critique, score: 0.64, confidence: 0.6, uncertain: false }] },
  ];
}

function distance(
  value: number,
  source: "professor" | "generated",
  tree?: { distance: number; excess: number; steps: number },
): StoredServiceDistanceResult {
  return {
    problem_id: "rprob_mock_ready",
    model: "flowcfg-v2.2-learned-d96",
    model_version: null,
    distances: [
      {
        reference_id: source === "professor" ? "ref-professor" : "ref-generated",
        reference_source: source,
        distance: value,
        cosine_similarity: Math.max(0, 1 - value),
        l2_distance: Math.sqrt(value * 2),
      },
    ],
    average: {
      distance: value,
      cosine_similarity: Math.max(0, 1 - value),
      l2_distance: Math.sqrt(value * 2),
    },
    uncertainty_tree: tree
      ? {
          distance: tree.distance,
          excess: tree.excess,
          steps: tree.steps,
          sequence: ["root", "leaf"],
          cheapest_step_frac: 0.7,
          unique_frac: 1,
        }
      : null,
  };
}

type DemoPersonSpec = {
  id: string;
  displayName: string;
  sessions: number;
  lastActivityAt: string;
  latestDistance: number;
  source: "professor" | "generated";
  tree?: { distance: number; excess: number; steps: number };
  skills: [string, string, string, string];
  aiUse: [string, string, string];
  maturity?: number;
};

const PEOPLE: readonly DemoPersonSpec[] = [
  {
    id: "ada",
    displayName: "Ada",
    sessions: 3,
    lastActivityAt: "2026-12-12T16:20:00.000Z",
    latestDistance: 0.22,
    source: "professor",
    tree: { distance: 0.31, excess: 0.4, steps: 2 },
    skills: ["relational", "evaluate", "strategic_thinking", "proficient"],
    aiUse: ["none", "none", "none"],
    maturity: 0.78,
  },
  {
    id: "bev",
    displayName: "Bev",
    sessions: 2,
    lastActivityAt: "2026-12-12T11:04:00.000Z",
    latestDistance: 0.41,
    source: "professor",
    tree: { distance: 0.55, excess: 0.9, steps: 3 },
    skills: ["relational", "analyse", "strategic_thinking", "competent"],
    aiUse: ["operate", "mid", "verify"],
  },
  {
    id: "cam",
    displayName: "Cam",
    sessions: 2,
    lastActivityAt: "2026-12-11T18:40:00.000Z",
    latestDistance: 0.68,
    source: "professor",
    tree: { distance: 0.82, excess: 1.1, steps: 3 },
    skills: ["multistructural", "apply", "skills_and_concepts", "competent"],
    aiUse: ["operate", "pre", "skim"],
  },
  {
    id: "deb",
    displayName: "Deb",
    sessions: 1,
    lastActivityAt: "2026-12-11T09:12:00.000Z",
    latestDistance: 1.12,
    source: "generated",
    skills: ["unistructural", "understand", "recall", "advanced_beginner"],
    aiUse: ["outsource", "pre", "skim"],
  },
  {
    id: "eli",
    displayName: "Eli",
    sessions: 2,
    lastActivityAt: "2026-12-12T08:02:00.000Z",
    latestDistance: 0.19,
    source: "professor",
    tree: { distance: 0.28, excess: 0.3, steps: 2 },
    skills: ["extended_abstract", "create", "extended_thinking", "expert"],
    aiUse: ["none", "none", "none"],
  },
  {
    id: "fay",
    displayName: "Fay",
    sessions: 1,
    lastActivityAt: "2026-12-10T15:30:00.000Z",
    latestDistance: 0.54,
    source: "professor",
    tree: { distance: 0.66, excess: 0.8, steps: 2 },
    skills: ["relational", "analyse", "strategic_thinking", "competent"],
    aiUse: ["operate", "mid", "verify"],
  },
  {
    id: "gio",
    displayName: "Gio",
    sessions: 3,
    lastActivityAt: "2026-12-12T13:18:00.000Z",
    latestDistance: 0.33,
    source: "professor",
    tree: { distance: 0.44, excess: 0.5, steps: 2 },
    skills: ["relational", "evaluate", "strategic_thinking", "proficient"],
    aiUse: ["operate", "post", "reconstruct"],
  },
  {
    id: "han",
    displayName: "Han",
    sessions: 1,
    lastActivityAt: "2026-12-09T19:00:00.000Z",
    latestDistance: 1.48,
    source: "generated",
    skills: ["prestructural", "remember", "recall", "novice"],
    aiUse: ["outsource", "pre", "skim"],
  },
  {
    id: "ira",
    displayName: "Ira",
    sessions: 2,
    lastActivityAt: "2026-12-11T21:10:00.000Z",
    latestDistance: 0.77,
    source: "professor",
    tree: { distance: 0.91, excess: 1.2, steps: 4 },
    skills: ["multistructural", "apply", "skills_and_concepts", "advanced_beginner"],
    aiUse: ["recall", "mid", "skim"],
  },
  {
    id: "jules",
    displayName: "Jules",
    sessions: 2,
    lastActivityAt: "2026-12-12T07:44:00.000Z",
    latestDistance: 0.29,
    source: "professor",
    tree: { distance: 0.36, excess: 0.4, steps: 2 },
    skills: ["relational", "analyse", "extended_thinking", "proficient"],
    aiUse: ["none", "none", "none"],
  },
  {
    id: "kai",
    displayName: "Kai",
    sessions: 1,
    lastActivityAt: "2026-12-08T14:22:00.000Z",
    latestDistance: 0.96,
    source: "generated",
    skills: ["unistructural", "understand", "skills_and_concepts", "advanced_beginner"],
    aiUse: ["operate", "mid", "verify"],
  },
  {
    id: "lee",
    displayName: "Lee",
    sessions: 3,
    lastActivityAt: "2026-12-12T17:01:00.000Z",
    latestDistance: 0.47,
    source: "professor",
    tree: { distance: 0.58, excess: 0.7, steps: 3 },
    skills: ["multistructural", "apply", "strategic_thinking", "competent"],
    aiUse: ["operate", "mid", "reconstruct"],
  },
  {
    id: "mo",
    displayName: "Mo",
    sessions: 1,
    lastActivityAt: "2026-12-10T10:05:00.000Z",
    latestDistance: 0.61,
    source: "professor",
    tree: { distance: 0.73, excess: 0.9, steps: 3 },
    skills: ["relational", "analyse", "skills_and_concepts", "competent"],
    aiUse: ["none", "none", "none"],
  },
  {
    id: "nik",
    displayName: "Nik",
    sessions: 2,
    lastActivityAt: "2026-12-11T12:50:00.000Z",
    latestDistance: 1.31,
    source: "generated",
    skills: ["unistructural", "apply", "recall", "novice"],
    aiUse: ["outsource", "pre", "skim"],
  },
  {
    id: "oli",
    displayName: "Oli",
    sessions: 1,
    lastActivityAt: "2026-12-09T08:30:00.000Z",
    latestDistance: 0.38,
    source: "professor",
    tree: { distance: 0.49, excess: 0.6, steps: 2 },
    skills: ["extended_abstract", "create", "extended_thinking", "proficient"],
    aiUse: ["operate", "post", "verify"],
  },
  {
    id: "pia",
    displayName: "Pia",
    sessions: 2,
    lastActivityAt: "2026-12-12T15:12:00.000Z",
    latestDistance: 0.58,
    source: "professor",
    tree: { distance: 0.7, excess: 0.8, steps: 3 },
    skills: ["multistructural", "evaluate", "strategic_thinking", "competent"],
    aiUse: ["operate", "mid", "verify"],
  },
];

function identityFor(id: string): string {
  return `lti:https://demo.uncertain.systems:${id}`;
}

function maturityFor(spec: DemoPersonSpec, taxonomies: ReturnType<typeof work>): MentalModelMaturityReading | null {
  if (spec.maturity != null) {
    const value_band = mentalModelValueBand(spec.maturity);
    return {
      value: spec.maturity,
      value_band,
      confidence: 0.8,
      inconclusive: false,
      definition: mentalModelMaturityDefinition(value_band),
    };
  }
  return mentalModelMaturityFromSolo(taxonomies.find((row) => row.id === "solo") ?? null);
}

function learnerFromSpec(spec: DemoPersonSpec): LtiActivityLearnerRow {
  const distanceResult = distance(spec.latestDistance, spec.source, spec.tree);
  const taxonomies = work(...spec.skills);
  const mentalModelMaturity = maturityFor(spec, taxonomies);
  return {
    identity: identityFor(spec.id),
    lmsUserId: spec.id,
    displayName: spec.displayName,
    sessionCount: spec.sessions,
    latestDistance: spec.latestDistance,
    averageDistance: spec.latestDistance,
    nearestClusterId: null,
    nearestClusterName: null,
    lastActivityAt: spec.lastActivityAt,
    distanceResult,
    taxonomies,
    aiUseTaxonomies: ai(...spec.aiUse),
    mentalModelMaturity,
    referenceProximity: {
      cosine_similarity: Math.max(0, 1 - spec.latestDistance),
      distance: spec.latestDistance,
    },
    skillsModel:
      spec.sessions >= 3
        ? readySkillsModel(spec.sessions, taxonomies)
        : insufficientSkillsModel(spec.sessions),
  };
}

export function presentHostedResultsDemoGroup(door: HostedResultsDoor): LtiActivityResultsModel {
  const learners = PEOPLE.map(learnerFromSpec);
  return {
    protocolName: RESULTS_DEMO_PROTOCOL_NAME,
    previewHref: "",
    publicToken: RESULTS_DEMO_TOKEN,
    resultsBasePath: demoResultsGroupPath(door),
    door,
    learners,
    clusters: [],
    histogram: distanceHistogram(learners.map((row) => row.latestDistance)),
    cohort: {
      ...emptyLtiActivityCohort(),
      learnerCount: learners.length,
      dataState: "ready",
    },
    learnerSessions: {},
    learnerTimelines: {},
  };
}

function runFrom(
  spec: DemoPersonSpec,
  input: {
    runId: string;
    createdAt: string;
    distance: StoredServiceDistanceResult;
    skills: StoredTaxonomyReading[];
    aiUse: StoredTaxonomyReading[];
  },
): LtiActivityPersonRun {
  return {
    runId: input.runId,
    embeddingId: `${spec.id}-${input.runId}`,
    createdAt: input.createdAt,
    origin: "human",
    person: presentPersonReadings({
      id: `${spec.id}-${input.runId}`,
      displayName: spec.displayName,
      origin: "human",
      lastActivityAt: input.createdAt,
      sessionCount: spec.sessions,
      distanceResult: input.distance,
      taxonomies: input.skills,
      aiUseTaxonomies: input.aiUse,
      mentalModelMaturity: maturityFor(spec, input.skills),
      referenceProximity: {
        cosine_similarity: input.distance.average?.cosine_similarity ?? null,
        distance: input.distance.average?.distance ?? null,
      },
      skillsModel:
        spec.sessions >= 3
          ? readySkillsModel(spec.sessions, input.skills)
          : insufficientSkillsModel(spec.sessions),
    }),
  };
}

const ADA_RUNS: LtiActivityPersonRun[] = (() => {
  const spec = PEOPLE[0]!;
  return [
    runFrom(spec, {
      runId: "run-3",
      createdAt: "2026-12-12T16:20:00.000Z",
      distance: distance(0.22, "professor", { distance: 0.31, excess: 0.4, steps: 2 }),
      skills: work("relational", "evaluate", "strategic_thinking", "proficient"),
      aiUse: ai("none", "none", "none"),
    }),
    runFrom(spec, {
      runId: "run-2",
      createdAt: "2026-12-08T14:10:00.000Z",
      distance: distance(0.51, "professor", { distance: 0.64, excess: 0.8, steps: 3 }),
      skills: work("relational", "analyse", "strategic_thinking", "competent"),
      aiUse: ai("operate", "mid", "verify"),
    }),
    runFrom(spec, {
      runId: "run-1",
      createdAt: "2026-12-02T11:00:00.000Z",
      distance: distance(0.88, "generated"),
      skills: work("multistructural", "apply", "skills_and_concepts", "advanced_beginner"),
      aiUse: ai("outsource", "pre", "skim"),
    }),
  ];
})();

function priorRun(spec: DemoPersonSpec): LtiActivityPersonRun {
  return runFrom(spec, {
    runId: "run-prior",
    createdAt: "2026-12-04T10:00:00.000Z",
    distance: distance(Math.min(1.9, spec.latestDistance + 0.35), "generated"),
    skills: work("unistructural", "understand", "recall", "advanced_beginner"),
    aiUse: ai("operate", "pre", "skim"),
  });
}

function midRun(spec: DemoPersonSpec): LtiActivityPersonRun {
  if (spec.id === "gio") {
    return runFrom(spec, {
      runId: "run-mid",
      createdAt: "2026-12-08T11:42:00.000Z",
      distance: distance(0.49, "professor", { distance: 0.58, excess: 0.7, steps: 3 }),
      skills: work("relational", "analyse", "strategic_thinking", "competent"),
      aiUse: ai("operate", "mid", "verify"),
    });
  }
  if (spec.id === "lee") {
    return runFrom(spec, {
      runId: "run-mid",
      createdAt: "2026-12-08T15:26:00.000Z",
      distance: distance(0.64, "professor", { distance: 0.74, excess: 0.9, steps: 3 }),
      skills: work("multistructural", "apply", "skills_and_concepts", "advanced_beginner"),
      aiUse: ai("operate", "pre", "skim"),
    });
  }
  return runFrom(spec, {
    runId: "run-mid",
    createdAt: "2026-12-08T12:00:00.000Z",
    distance: distance(
      Math.min(1.9, spec.latestDistance + 0.18),
      "professor",
      spec.tree
        ? {
            distance: spec.tree.distance + 0.12,
            excess: spec.tree.excess + 0.2,
            steps: spec.tree.steps + 1,
          }
        : undefined,
    ),
    skills: work("multistructural", "apply", "skills_and_concepts", "competent"),
    aiUse: ai("operate", "mid", "verify"),
  });
}

function runsFor(spec: DemoPersonSpec): LtiActivityPersonRun[] {
  if (spec.id === "ada") return ADA_RUNS;
  const latest = runFrom(spec, {
    runId: "run-latest",
    createdAt: spec.lastActivityAt,
    distance: distance(spec.latestDistance, spec.source, spec.tree),
    skills: work(...spec.skills),
    aiUse: ai(...spec.aiUse),
  });
  if (spec.sessions <= 1) return [latest];
  if (spec.sessions >= 3) return [latest, midRun(spec), priorRun(spec)];
  return [latest, priorRun(spec)];
}

export function presentHostedResultsDemoPerson(
  door: HostedResultsDoor,
  externalUserId: string,
): LtiActivityPersonResultsModel | null {
  const id = String(externalUserId || "").trim().toLowerCase();
  const spec = PEOPLE.find((row) => row.id === id) ?? null;
  if (!spec) return null;
  return {
    protocolName: RESULTS_DEMO_PROTOCOL_NAME,
    previewHref: "",
    publicToken: RESULTS_DEMO_TOKEN,
    resultsBasePath: demoResultsGroupPath(door),
    door,
    externalUserId: spec.id,
    identity: identityFor(spec.id),
    displayName: spec.displayName,
    people: PEOPLE.map((row) => ({ id: row.id, displayName: row.displayName })),
    runs: runsFor(spec),
    skillsModel:
      spec.sessions >= 3
        ? readySkillsModel(spec.sessions, work(...spec.skills))
        : insufficientSkillsModel(spec.sessions),
  };
}

export function demoResultsPeople(): readonly { id: string; displayName: string }[] {
  return PEOPLE.map((row) => ({ id: row.id, displayName: row.displayName }));
}

export function parseDemoResultsDoor(value: unknown): HostedResultsDoor {
  return String(value || "").trim() === "signed" ? "signed" : "lti";
}
