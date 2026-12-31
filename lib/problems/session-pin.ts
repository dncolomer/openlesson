/**
 * Pin a session to the embeddings-service (problem id, published version)
 * at start. New launches use the latest published version. A run already
 * started stays on the version it started on.
 */

export const SESSION_PROBLEM_PIN_JSON_KEYS = [
  "embeddings_problem_id",
  "embeddings_problem_version",
] as const;

export type SessionProblemPin = {
  embeddingsProblemId: string;
  embeddingsProblemVersion: number | null;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseProblemVersion(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

export const UNPUBLISHED_LEARNER_LAUNCH_MESSAGE =
  "This activity has no published version yet. Authors can preview a draft. People cannot start until a version is published.";

export function flowHasPublishedProblemVersion(flow: {
  embeddingsProblemId?: string | null;
  embeddingsProblemVersion?: number | null;
}): boolean {
  if (!text(flow.embeddingsProblemId)) return true;
  return parseProblemVersion(flow.embeddingsProblemVersion) != null;
}

export type ResultsVersionFilter = { kind: "all" } | { kind: "latest" } | { kind: "exact"; version: number };

export function parseResultsVersionFilter(value: unknown): ResultsVersionFilter {
  if (value == null) return { kind: "all" };
  const raw = String(value).trim().toLowerCase();
  if (!raw || raw === "all") return { kind: "all" };
  if (raw === "latest") return { kind: "latest" };
  const version = parseProblemVersion(raw);
  if (!version) return { kind: "all" };
  return { kind: "exact", version };
}

export function problemVersionFromStoredRaw(raw: unknown): number | null {
  return parseSessionProblemPin(raw)?.embeddingsProblemVersion ?? null;
}

export function parseSessionProblemPin(source: unknown): SessionProblemPin | null {
  const rec =
    source && typeof source === "object" && !Array.isArray(source)
      ? (source as Record<string, unknown>)
      : {};
  const embeddingsProblemId = text(
    rec.embeddings_problem_id ?? rec.embeddingsProblemId ?? rec.catalog_problem_id,
  );
  if (!embeddingsProblemId) return null;
  return {
    embeddingsProblemId,
    embeddingsProblemVersion: parseProblemVersion(
      rec.embeddings_problem_version ?? rec.embeddingsProblemVersion ?? rec.version,
    ),
  };
}

export function sessionProblemPinFields(pin: SessionProblemPin | null | undefined): {
  embeddings_problem_id: string | null;
  embeddings_problem_version: number | null;
} {
  if (!pin?.embeddingsProblemId) {
    return { embeddings_problem_id: null, embeddings_problem_version: null };
  }
  return {
    embeddings_problem_id: pin.embeddingsProblemId,
    embeddings_problem_version: pin.embeddingsProblemVersion,
  };
}

export function mergeProblemPinJson(
  current: Record<string, unknown> | null | undefined,
  pin: SessionProblemPin | null | undefined,
): Record<string, unknown> {
  const next = { ...(current ?? {}) };
  if (!pin?.embeddingsProblemId) return next;
  next.embeddings_problem_id = pin.embeddingsProblemId;
  if (pin.embeddingsProblemVersion != null) {
    next.embeddings_problem_version = pin.embeddingsProblemVersion;
  }
  return next;
}

export function pinFromFlow(flow: {
  embeddingsProblemId?: string | null;
  embeddingsProblemVersion?: number | null;
}): SessionProblemPin | null {
  const embeddingsProblemId = text(flow.embeddingsProblemId);
  if (!embeddingsProblemId) return null;
  return {
    embeddingsProblemId,
    embeddingsProblemVersion: parseProblemVersion(flow.embeddingsProblemVersion),
  };
}

export function resolvePinnedVersion(input: {
  session?: unknown;
  guestLink?: unknown;
  metadata?: unknown;
  result?: unknown;
  flowId?: string | null;
  flowVersion?: number | null;
}): SessionProblemPin | null {
  const pinned =
    parseSessionProblemPin(input.session) ||
    parseSessionProblemPin(input.guestLink) ||
    parseSessionProblemPin(input.metadata) ||
    parseSessionProblemPin(input.result);
  if (pinned?.embeddingsProblemVersion != null) return pinned;
  const problemId = pinned?.embeddingsProblemId || text(input.flowId);
  if (!problemId) return pinned;
  return {
    embeddingsProblemId: problemId,
    embeddingsProblemVersion: parseProblemVersion(input.flowVersion) ?? pinned?.embeddingsProblemVersion ?? null,
  };
}
