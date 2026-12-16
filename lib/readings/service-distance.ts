/**
 * Read stored product distance from POST /v1/problems/{id}/distance.
 * Never compute tree-mismatch or read projectedPolicy.distance.
 */

export type StoredPairDistance = {
  distance: number;
  cosine_similarity: number | null;
  l2_distance: number | null;
};

export type StoredReferenceDistance = StoredPairDistance & {
  reference_id: string;
  reference_source: string;
};

export type StoredUncertaintyTree = {
  distance: number;
  excess: number | null;
  steps: number | null;
  sequence: string[];
  cheapest_step_frac: number | null;
  unique_frac: number | null;
};

export type StoredServiceDistanceResult = {
  problem_id: string | null;
  model: string | null;
  model_version: string | null;
  distances: StoredReferenceDistance[];
  average: StoredPairDistance | null;
  uncertainty_tree: StoredUncertaintyTree | null;
};

export type DistanceReadingStatus = "ready" | "uncertain" | "empty";

export type DistanceReferenceView = {
  referenceId: string;
  referenceSource: string;
  sourceLabel: string;
  distance: number;
  cosine: number | null;
  l2: number | null;
};

export type DistanceReading = {
  value: number | null;
  status: DistanceReadingStatus;
  source: "professor" | "average" | null;
  referenceId: string | null;
  referenceSource: string | null;
  references: DistanceReferenceView[];
  average: StoredPairDistance | null;
  uncertaintyTree: StoredUncertaintyTree | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function finiteNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

function parsePair(value: unknown): StoredPairDistance | null {
  const record = asRecord(value);
  const distance = finiteNumber(record?.distance);
  if (distance == null) return null;
  return {
    distance,
    cosine_similarity: finiteNumber(record?.cosine_similarity ?? record?.cosineSimilarity),
    l2_distance: finiteNumber(record?.l2_distance ?? record?.l2Distance),
  };
}

function parseReference(value: unknown): StoredReferenceDistance | null {
  const record = asRecord(value);
  const pair = parsePair(value);
  const referenceId = text(record?.reference_id ?? record?.referenceId);
  if (!pair || !referenceId) return null;
  return {
    ...pair,
    reference_id: referenceId,
    reference_source: text(record?.reference_source ?? record?.referenceSource) || "unknown",
  };
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => text(item)).filter(Boolean);
}

const DISTANCE_KEYS = [
  "distance_result",
  "distanceResult",
  "distance_response",
  "distanceResponse",
  "service_distance_result",
  "serviceDistanceResult",
  "service_distance",
  "serviceDistance",
  "reference_distance",
  "referenceDistance",
] as const;

const UNCERTAINTY_KEYS = [
  "uncertainty_tree",
  "uncertaintyTree",
  "tree_mismatch",
  "treeMismatch",
] as const;

function firstDefined(record: Record<string, unknown> | null, keys: readonly string[]): unknown {
  if (!record) return undefined;
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

/**
 * True when the payload is a walk on the uncertainty tree (tree-mismatch /
 * projectedPolicy), not a stored service distance to reference embeddings.
 */
export function looksLikeTreeWalk(value: unknown): boolean {
  const record = asRecord(value);
  if (!record) return false;
  if (Array.isArray(record.distances) || record.average != null) return false;
  if (text(record.reference_id ?? record.referenceId) || text(record.problem_id ?? record.problemId)) {
    return false;
  }
  const hasSequence = Array.isArray(record.sequence);
  const hasWalk =
    record.excess != null ||
    record.steps != null ||
    record.cheapest_step_frac != null ||
    record.cheapestStepFrac != null;
  return hasSequence && hasWalk;
}

export function parseStoredUncertaintyTree(value: unknown): StoredUncertaintyTree | null {
  const record = asRecord(value);
  if (!record) return null;
  const nested = asRecord(record.uncertainty_tree ?? record.uncertaintyTree ?? record.tree_mismatch ?? record.treeMismatch);
  const source = nested ?? record;
  if (source.learned === true) return null;
  const distance = finiteNumber(source.distance);
  if (distance == null) return null;
  const excess = finiteNumber(source.excess);
  const steps = finiteNumber(source.steps);
  const sequence = stringList(source.sequence);
  const hasWalk = excess != null || steps != null || sequence.length > 0 || source.learned === false;
  if (!hasWalk && !nested) return null;
  return {
    distance,
    excess,
    steps,
    sequence,
    cheapest_step_frac: finiteNumber(source.cheapest_step_frac ?? source.cheapestStepFrac),
    unique_frac: finiteNumber(source.unique_frac ?? source.uniqueFrac),
  };
}

export function parseStoredServiceDistanceResult(
  value: unknown,
): StoredServiceDistanceResult | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return {
      problem_id: null,
      model: null,
      model_version: null,
      distances: [],
      average: { distance: value, cosine_similarity: null, l2_distance: null },
      uncertainty_tree: null,
    };
  }
  const record = asRecord(value);
  if (!record) return null;
  if (looksLikeTreeWalk(record) && !firstDefined(record, DISTANCE_KEYS)) {
    const treeOnly = parseStoredUncertaintyTree(record);
    if (!treeOnly) return null;
    return {
      problem_id: null,
      model: null,
      model_version: null,
      distances: [],
      average: null,
      uncertainty_tree: treeOnly,
    };
  }
  const nestedRefs = asRecord(record.reference_embeddings);
  const distanceRows = Array.isArray(record.distances)
    ? record.distances
    : Array.isArray(nestedRefs?.distances)
      ? nestedRefs.distances
      : [];
  const distances = distanceRows
    .map(parseReference)
    .filter((row): row is StoredReferenceDistance => Boolean(row));
  const average = parsePair(record.average) ?? parsePair(nestedRefs?.average);
  const lone = looksLikeTreeWalk(record)
    ? null
    : finiteNumber(
        record.distance ?? record.service_distance ?? record.serviceDistance ?? record.reference_distance,
      );
  const uncertainty_tree = parseStoredUncertaintyTree(
    firstDefined(record, UNCERTAINTY_KEYS) ?? (looksLikeTreeWalk(record) ? record : null),
  );
  if (!distances.length && !average && lone == null && !uncertainty_tree) return null;
  return {
    problem_id: text(record.problem_id ?? record.problemId) || null,
    model: text(record.model) || null,
    model_version: text(record.model_version ?? record.modelVersion) || null,
    distances,
    average:
      average ??
      (lone == null ? null : { distance: lone, cosine_similarity: null, l2_distance: null }),
    uncertainty_tree,
  };
}

export function mergeTree(
  result: StoredServiceDistanceResult | null,
  tree: StoredUncertaintyTree | null,
): StoredServiceDistanceResult | null {
  if (!result && !tree) return null;
  if (!result) {
    return {
      problem_id: null,
      model: null,
      model_version: null,
      distances: [],
      average: null,
      uncertainty_tree: tree,
    };
  }
  if (result.uncertainty_tree || !tree) return result;
  return { ...result, uncertainty_tree: tree };
}

/**
 * Pull a stored service-distance payload off a sample, learner row, or embedding raw.
 * Ignores projectedPolicy (tree mismatch).
 */
export function storedServiceDistanceFromUnknown(value: unknown): StoredServiceDistanceResult | null {
  const record = asRecord(value);
  if (!record) return parseStoredServiceDistanceResult(value);
  if (record.projectedPolicy != null && !firstDefined(record, DISTANCE_KEYS) && !firstDefined(record, UNCERTAINTY_KEYS)) {
    const nestedRaw = asRecord(record.raw);
    if (!firstDefined(nestedRaw, DISTANCE_KEYS) && !firstDefined(nestedRaw, UNCERTAINTY_KEYS)) {
      return null;
    }
  }
  const nestedRaw = asRecord(record.raw);
  const embedding = asRecord(record.embedding);
  const embeddingRaw = asRecord(embedding?.raw);
  const layers = [record, nestedRaw, embedding, embeddingRaw];
  let parsed: StoredServiceDistanceResult | null = null;
  for (const layer of layers) {
    for (const key of DISTANCE_KEYS) {
      const candidate = layer?.[key];
      if (candidate == null) continue;
      const next = parseStoredServiceDistanceResult(candidate);
      if (next) {
        parsed = mergeTree(parsed, next.uncertainty_tree);
        parsed = {
          ...(parsed ?? next),
          ...next,
          uncertainty_tree: next.uncertainty_tree ?? parsed?.uncertainty_tree ?? null,
        };
      }
    }
  }
  if (!parsed) {
    parsed = parseStoredServiceDistanceResult(value);
  }
  let tree: StoredUncertaintyTree | null = parsed?.uncertainty_tree ?? null;
  for (const layer of layers) {
    if (tree) break;
    tree = parseStoredUncertaintyTree(firstDefined(layer, UNCERTAINTY_KEYS));
  }
  return mergeTree(parsed, tree);
}

export function referenceSourceLabel(source: string | null | undefined): string {
  const id = String(source || "").trim().toLowerCase();
  if (id === "professor") return "Professor";
  if (id === "generated") return "Generated";
  if (!id || id === "unknown") return "Reference embedding";
  return id
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function emptyReading(tree: StoredUncertaintyTree | null = null): DistanceReading {
  return {
    value: null,
    status: "empty",
    source: null,
    referenceId: null,
    referenceSource: null,
    references: [],
    average: null,
    uncertaintyTree: tree,
  };
}

export function productDistanceReading(
  result: StoredServiceDistanceResult | null | undefined,
): DistanceReading {
  if (!result) return emptyReading();
  const references = result.distances.map((row) => ({
    referenceId: row.reference_id,
    referenceSource: row.reference_source,
    sourceLabel: referenceSourceLabel(row.reference_source),
    distance: row.distance,
    cosine: row.cosine_similarity,
    l2: row.l2_distance,
  }));
  const professor = result.distances
    .filter((row) => row.reference_source === "professor")
    .slice()
    .sort((a, b) => a.distance - b.distance || a.reference_id.localeCompare(b.reference_id));
  const nearestProfessor = professor[0] ?? null;
  if (nearestProfessor) {
    return {
      value: nearestProfessor.distance,
      status: "ready",
      source: "professor",
      referenceId: nearestProfessor.reference_id,
      referenceSource: nearestProfessor.reference_source,
      references,
      average: result.average,
      uncertaintyTree: result.uncertainty_tree,
    };
  }
  if (result.average && Number.isFinite(result.average.distance)) {
    const generated = result.distances.find((row) => row.reference_source === "generated") ?? null;
    const onlyGenerated =
      Boolean(generated) && !result.distances.some((row) => row.reference_source === "professor");
    return {
      value: result.average.distance,
      status: onlyGenerated ? "uncertain" : "ready",
      source: "average",
      referenceId: generated?.reference_id ?? null,
      referenceSource: generated?.reference_source ?? null,
      references,
      average: result.average,
      uncertaintyTree: result.uncertainty_tree,
    };
  }
  const any = result.distances[0] ?? null;
  if (any) {
    return {
      value: any.distance,
      status: any.reference_source === "professor" ? "ready" : "uncertain",
      source: any.reference_source === "professor" ? "professor" : "average",
      referenceId: any.reference_id,
      referenceSource: any.reference_source,
      references,
      average: result.average,
      uncertaintyTree: result.uncertainty_tree,
    };
  }
  return emptyReading(result.uncertainty_tree);
}

export function formatStoredDistance(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "Not yet";
  if (value === 0) return "0";
  if (value >= 10) return value.toFixed(2);
  if (value >= 1) return value.toFixed(3);
  return value.toFixed(4);
}
