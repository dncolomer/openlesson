/**
 * One class map (knowledge region) per LTI activity.
 * The rest of the app can still hold several regions; LTI editor and results
 * resolve a single parent for the protocol.
 */

import { FLOW_EMBEDDING_DIM, FLOW_EMBEDDING_MODEL_ID, FLOW_EMBEDDING_PATH_TEXT_MODEL_ID } from "@/lib/flow-embedding";
import type { CustomVerificationModelSpec } from "@/lib/knowledge-config";

export const LTI_CLASS_MAP_MARKER = "lti-activity-class-map";
export const LTI_CLASS_MAP_UNLINKED_MARKER = "lti-activity-class-map:unlinked";

export const CLASS_MAP_EMPTY_COPY =
  "You'll see data here as students start working through the activity. You can also add a simulated class and your reference solution to see them here alongside your students.";

export type LtiClassMapContents = {
  simulatedClass: boolean;
  aiUse: boolean;
  referenceSolution: boolean;
  realStudents: boolean;
};

export type LtiClassMapRegionRow = {
  id: string;
  name?: unknown;
  description?: unknown;
  created_at?: unknown;
  subject_count?: unknown;
  verify_flow_id?: unknown;
  embedding_model_id?: unknown;
};

function text(value: unknown): string {
  return String(value || "").trim();
}

export function classMapHasData(contents: LtiClassMapContents): boolean {
  return (
    contents.simulatedClass || contents.aiUse || contents.referenceSolution || contents.realStudents
  );
}

export function isLtiClassMapParentRow(row: {
  description?: unknown;
  embedding_model_id?: unknown;
}): boolean {
  if (text(row.embedding_model_id) === FLOW_EMBEDDING_PATH_TEXT_MODEL_ID) return false;
  if (text(row.description).includes("region-simulation-cluster:")) return false;
  if (text(row.description).includes(LTI_CLASS_MAP_UNLINKED_MARKER)) return false;
  return true;
}

export function emptyLtiClassMapSpec(name: string): CustomVerificationModelSpec {
  return {
    name,
    embedding_model_id: FLOW_EMBEDDING_MODEL_ID,
    dim: FLOW_EMBEDDING_DIM,
    centroid: Array.from({ length: FLOW_EMBEDDING_DIM }, () => 0),
    cohort_cohesion: 0,
    mean_radius: 0,
    cosine_threshold: 0,
    // knowledge_regions.subject_count CHECK is >= 1; 0 is rejected on insert.
    subject_count: 1,
    subjects: [],
  };
}

export function classMapNameForActivity(title: string): string {
  const name = String(title || "").trim() || "Activity";
  return `${name} class map`;
}

function parentScore(row: LtiClassMapRegionRow): number {
  const name = text(row.name).toLowerCase();
  const description = text(row.description);
  let score = 0;
  if (name.includes("class map")) score += 8;
  if (description.includes(LTI_CLASS_MAP_MARKER)) score += 4;
  score += Math.max(0, Number(row.subject_count) || 0);
  return score;
}

/** Oldest, most complete parent wins when a flow still has several regions. */
export function pickLtiActivityClassMap(
  rows: readonly LtiClassMapRegionRow[],
): LtiClassMapRegionRow | null {
  const parents = rows.filter((row) => text(row.id) && isLtiClassMapParentRow(row));
  if (!parents.length) return null;
  const ranked = [...parents].sort((a, b) => {
    const scoreDelta = parentScore(b) - parentScore(a);
    if (scoreDelta) return scoreDelta;
    return text(a.created_at).localeCompare(text(b.created_at));
  });
  return ranked[0] ?? null;
}
