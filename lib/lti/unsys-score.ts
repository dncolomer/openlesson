import { knowledgeRegionUnsysDistance } from "@/lib/regions/knowledge-region-figure";

/** Shared fallback line items (no resource lineitem). Raw distance, not inverted. */
export const LTI_UNSYS_SCORE_MAXIMUM = 1000;

/** Activity column scale. Closer to the reference is a higher grade, 0–100. */
export const LTI_ACTIVITY_SCORE_MAXIMUM = 100;

export const LTI_AGS_TAG_LATEST = "unsys_distance";
export const LTI_AGS_TAG_AVERAGE = "unsys_average";

export function meanUnsysDistance(values: readonly number[]): number | null {
  const scored = values.filter((value) => Number.isFinite(value));
  if (!scored.length) return null;
  return scored.reduce((sum, value) => sum + value, 0) / scored.length;
}

export function unsysDistanceFromEmbeddingRaw(raw: unknown): number | null {
  return knowledgeRegionUnsysDistance(raw);
}

export type LtiUnsysScoreSet = {
  latest: number | null;
  average: number | null;
  observationCount: number;
  scoredCount: number;
};

export function ltiUnsysScores(input: {
  latestRaw?: unknown;
  distances: readonly number[];
}): LtiUnsysScoreSet {
  const fromLatest = unsysDistanceFromEmbeddingRaw(input.latestRaw);
  const scored = input.distances.filter((value) => Number.isFinite(value));
  const latest = fromLatest != null ? fromLatest : scored[0] ?? null;
  return {
    latest,
    average: meanUnsysDistance(scored.length ? scored : latest != null ? [latest] : []),
    observationCount: Math.max(input.distances.length, fromLatest != null ? 1 : 0),
    scoredCount: scored.length || (latest != null ? 1 : 0),
  };
}

export function ltiAgsComment(scores: LtiUnsysScoreSet): string {
  const latest = scores.latest == null ? "" : String(scores.latest);
  const average = scores.average == null ? "" : String(scores.average);
  return `unsys_distance=${latest}; unsys_average=${average}; observations=${scores.observationCount}`;
}

/**
 * LMS activity column: invert latest distance (same number the instructor
 * results table shows) onto 0–100 so nearer work is a higher grade.
 */
export function ltiActivityScoreGiven(distance: number | null): number | null {
  if (distance == null || !Number.isFinite(distance)) return null;
  const loss = Math.min(Math.max(distance, 0), LTI_ACTIVITY_SCORE_MAXIMUM);
  return Math.round((LTI_ACTIVITY_SCORE_MAXIMUM - loss) * 100) / 100;
}

export function ltiAgsGradingProgress(score: number | null): "FullyGraded" | "Pending" {
  return score != null && Number.isFinite(score) ? "FullyGraded" : "Pending";
}
