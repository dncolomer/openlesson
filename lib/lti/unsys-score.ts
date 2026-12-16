import { termsFor, type ProductAudience } from "@/lib/audience/terminology";
import { knowledgeRegionUnsysDistance } from "@/lib/regions/knowledge-region-figure";

/** Shared fallback line items (no resource lineitem). Alignment is scaled to this max. */
export const LTI_UNSYS_SCORE_MAXIMUM = 1000;

/** Activity column scale. On the class path = 100; farther from the typical path = lower. */
export const LTI_ACTIVITY_SCORE_MAXIMUM = 100;

export const LTI_AGS_TAG_LATEST = "unsys_distance";
export const LTI_AGS_TAG_AVERAGE = "unsys_average";
export const LTI_AGS_TAG_PATH = "path_alignment";

/** Distance at or below this (after 0–100 clamp) reads as on the class path. */
export const LTI_PATH_ON_TRACK_MAX = 15;
/** Distance above on-track and at or below this reads as drifting. */
export const LTI_PATH_DRIFTING_MAX = 50;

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

export type LtiPathStatus = "on_track" | "drifting" | "far_off";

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

/**
 * 0–100 alignment for the LMS activity column and teacher-facing grade.
 * Distance 0 (on the class's typical path) maps to 100. Distance is clamped at 100.
 */
export function ltiActivityScoreGiven(distance: number | null): number | null {
  if (distance == null || !Number.isFinite(distance)) return null;
  const loss = Math.min(Math.max(distance, 0), LTI_ACTIVITY_SCORE_MAXIMUM);
  return Math.round((LTI_ACTIVITY_SCORE_MAXIMUM - loss) * 100) / 100;
}

/**
 * Alignment on an existing line item's scoreMaximum (e.g. 1000 for tagged
 * latest/average columns). Same tags and maxima; only the posted value changes.
 */
export function ltiScaledAlignment(
  distance: number | null,
  scoreMaximum: number = LTI_UNSYS_SCORE_MAXIMUM,
): number | null {
  const alignment = ltiActivityScoreGiven(distance);
  if (alignment == null) return null;
  const max =
    Number.isFinite(scoreMaximum) && scoreMaximum > 0 ? scoreMaximum : LTI_ACTIVITY_SCORE_MAXIMUM;
  if (max === LTI_ACTIVITY_SCORE_MAXIMUM) return alignment;
  return Math.round((alignment / LTI_ACTIVITY_SCORE_MAXIMUM) * max * 100) / 100;
}

export function ltiPathStatus(distance: number | null): LtiPathStatus | null {
  if (distance == null || !Number.isFinite(distance)) return null;
  const loss = Math.min(Math.max(distance, 0), LTI_ACTIVITY_SCORE_MAXIMUM);
  if (loss <= LTI_PATH_ON_TRACK_MAX) return "on_track";
  if (loss <= LTI_PATH_DRIFTING_MAX) return "drifting";
  return "far_off";
}

function pathStatusLine(status: LtiPathStatus, audience?: ProductAudience | null): string {
  const t = termsFor(audience);
  if (status === "on_track") return t.pathOnTrack;
  if (status === "drifting") return t.pathDrifting;
  return t.pathFarOff;
}

/** Ten-character bar: filled toward on track. Plain text for Moodle FORMAT_PLAIN. */
export function ltiAlignmentBar(alignment: number): string {
  const clamped = Math.min(Math.max(alignment, 0), LTI_ACTIVITY_SCORE_MAXIMUM);
  const filled = Math.round(clamped / 10);
  const n = Math.min(10, Math.max(0, filled));
  return `[${"#".repeat(n)}${"-".repeat(10 - n)}]`;
}

/**
 * AGS comment shown in Moodle to teachers and students. FORMAT_PLAIN only.
 * No class-overview URL: students see this text, and /lti/results is staff-only.
 */
export function ltiAgsComment(
  scores: LtiUnsysScoreSet,
  audience?: ProductAudience | null,
): string {
  const lines: string[] = [];
  const status = ltiPathStatus(scores.latest);
  const alignment = ltiActivityScoreGiven(scores.latest);
  if (status && alignment != null) {
    lines.push(pathStatusLine(status, audience));
    lines.push(`On track ${ltiAlignmentBar(alignment)} far off`);
  } else {
    lines.push("No Uncertain Systems reading yet for this attempt.");
  }

  lines.push("");
  lines.push(
    audience === "signed"
      ? "This is how close this attempt sits to the typical path, from 0 to 100."
      : "This is how close this attempt sits to the class path, from 0 to 100.",
  );
  const attempts = Math.max(0, Math.floor(scores.observationCount) || 0);
  lines.push(attempts <= 1 ? "Based on 1 attempt." : `Based on ${attempts} attempts.`);
  lines.push("");
  lines.push("This summary is from Uncertain Systems.");
  return lines.join("\n");
}

export function ltiAgsGradingProgress(score: number | null): "FullyGraded" | "Pending" {
  return score != null && Number.isFinite(score) ? "FullyGraded" : "Pending";
}
