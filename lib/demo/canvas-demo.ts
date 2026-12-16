/**
 * Always-working Canvas LMS demo of the three readings view.
 * Fixture fields are stored copies labelled simulated. No live service call.
 */

import {
  presentClassView,
  presentPersonReadings,
  V3_PROOF_OF_WORK_EMBEDDINGS_ENGINE,
  type ThreeReadingsModel,
} from "@/lib/readings/three-readings";
import type { StoredServiceDistanceResult } from "@/lib/readings/service-distance";
import type { StoredTaxonomyReading } from "@/lib/readings/stored-taxonomies";

export const PUBLIC_CANVAS_DEMO_PATH = "/demo/canvas";
export const PUBLIC_CANVAS_DEMO_HREF = "https://www.uncertain.systems/demo/canvas";

function professorDistance(): StoredServiceDistanceResult {
  return {
    problem_id: "demo-canvas",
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

function generatedDistance(): StoredServiceDistanceResult {
  return {
    problem_id: "demo-canvas",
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

export function presentCanvasDemoReadings(selectedId?: string | null): ThreeReadingsModel {
  const people = [
    presentPersonReadings({
      id: "sim-ada",
      displayName: "Ada (simulated)",
      origin: "simulated",
      lastActivityAt: "2026-12-01T14:00:00.000Z",
      sessionCount: 2,
      distanceResult: professorDistance(),
      taxonomies: workDevelops("relational", "analyse", "strategic_thinking", "competent"),
      aiUseTaxonomies: aiUse("operate", "mid", "verify"),
    }),
    presentPersonReadings({
      id: "sim-bev",
      displayName: "Bev (simulated)",
      origin: "simulated",
      lastActivityAt: "2026-12-01T09:12:00.000Z",
      sessionCount: 1,
      distanceResult: generatedDistance(),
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
  const wanted = String(selectedId || "").trim();
  const selected =
    people.find((row) => row.id === wanted || row.displayName === wanted)?.id ?? people[0]?.id ?? null;
  return {
    title: "Three readings",
    subtitle: "Simulated Canvas demo",
    previewHref: null,
    people,
    selectedId: selected,
    simulated: true,
    engineName: V3_PROOF_OF_WORK_EMBEDDINGS_ENGINE,
    classView: presentClassView(people),
  };
}
