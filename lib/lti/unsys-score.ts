import { knowledgeRegionUnsysDistance } from "@/lib/regions/knowledge-region-figure";

/** Shared fallback line items (no resource lineitem). Alignment is scaled to this max. */
export const LTI_UNSYS_SCORE_MAXIMUM = 1000;

/** Activity column scale. On the class path = 100; farther from the typical path = lower. */
export const LTI_ACTIVITY_SCORE_MAXIMUM = 100;

export const LTI_AGS_TAG_LATEST = "unsys_distance";
export const LTI_AGS_TAG_AVERAGE = "unsys_average";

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

function pathStatusLine(status: LtiPathStatus): string {
  if (status === "on_track") {
    return "On track. This work sits on the class's typical path.";
  }
  if (status === "drifting") {
    return "Drifting. This work sits a little off the class's typical path.";
  }
  return "Well off the class path. This work sits far from the class's typical path.";
}

/** Ten-character bar: filled toward on track. Plain text for Moodle FORMAT_PLAIN. */
export function ltiAlignmentBar(alignment: number): string {
  const clamped = Math.min(Math.max(alignment, 0), LTI_ACTIVITY_SCORE_MAXIMUM);
  const filled = Math.round(clamped / 10);
  const n = Math.min(10, Math.max(0, filled));
  return `[${"#".repeat(n)}${"-".repeat(10 - n)}]`;
}

export type LtiAgsCommentOptions = {
  resultsUrl?: string;
};

/**
 * Teacher-facing AGS comment. Moodle stores this as FORMAT_PLAIN (HTML is not
 * rendered), so this is newline-separated plain text.
 */
export function ltiAgsComment(
  scores: LtiUnsysScoreSet,
  options?: LtiAgsCommentOptions,
): string {
  const lines: string[] = [];
  const status = ltiPathStatus(scores.latest);
  const alignment = ltiActivityScoreGiven(scores.latest);
  if (status && alignment != null) {
    lines.push(pathStatusLine(status));
    lines.push(`On track ${ltiAlignmentBar(alignment)} far off`);
  } else {
    lines.push("No Uncertain Systems reading yet for this attempt.");
  }

  lines.push("");
  lines.push("Latest is this attempt. Average is across attempts.");
  const attempts = Math.max(0, Math.floor(scores.observationCount) || 0);
  if (attempts <= 1) {
    lines.push(
      "Based on 1 attempt. With only one attempt, latest and average are the same.",
    );
  } else {
    lines.push(`Based on ${attempts} attempts.`);
  }

  const resultsUrl = String(options?.resultsUrl || "").trim();
  if (resultsUrl) {
    lines.push("");
    lines.push("Full class view in Uncertain Systems:");
    lines.push(resultsUrl);
  }
  lines.push("Moodle Grade on this activity opens that class overview.");
  return lines.join("\n");
}

export function ltiAgsGradingProgress(score: number | null): "FullyGraded" | "Pending" {
  return score != null && Number.isFinite(score) ? "FullyGraded" : "Pending";
}

export function ltiActivityResultsUrl(origin: string, flowToken: string): string | undefined {
  const base = String(origin || "").trim().replace(/\/$/, "");
  const token = String(flowToken || "").trim();
  if (!base || !token) return undefined;
  return `${base}/lti/results/${encodeURIComponent(token)}`;
}
