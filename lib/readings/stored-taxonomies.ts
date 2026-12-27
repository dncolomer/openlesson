export type StoredTypeReading = {
  id: string;
  score: number | null;
  confidence: number | null;
  uncertain: boolean;
};

export type StoredTaxonomyReading = {
  id: string;
  types: StoredTypeReading[];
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

function parseType(value: unknown): StoredTypeReading | null {
  const record = asRecord(value);
  const id = text(record?.id);
  if (!id) return null;
  const confidence = finiteNumber(record?.confidence);
  const explicitUncertain = record?.uncertain === true;
  const lowConfidence = confidence != null && confidence < 0.5;
  return {
    id,
    score: finiteNumber(record?.score),
    confidence,
    uncertain: explicitUncertain || lowConfidence,
  };
}

export function parseStoredTaxonomies(value: unknown): StoredTaxonomyReading[] {
  if (!Array.isArray(value)) return [];
  const out: StoredTaxonomyReading[] = [];
  for (const row of value) {
    const record = asRecord(row);
    const id = text(record?.id);
    if (!id) continue;
    const types = Array.isArray(record?.types)
      ? record.types.map(parseType).filter((item): item is StoredTypeReading => Boolean(item))
      : [];
    out.push({ id, types });
  }
  return out;
}

const WORK_DEVELOPS_IDS = new Set(["solo", "bloom", "dok", "dreyfus", "webb", "webb_dok"]);
const AI_USE_IDS = new Set(["content", "agency", "critique", "ai_use", "ai-use"]);

const TAXONOMY_KEYS = [
  "taxonomies",
  "skill_taxonomies",
  "skillTaxonomies",
  "how_work_develops",
  "howWorkDevelops",
] as const;

const AI_USE_KEYS = [
  "ai_use_taxonomies",
  "aiUseTaxonomies",
  "ai_use",
  "aiUse",
] as const;

const V4_AI_AXES = ["content", "agency", "critique"] as const;

function parseV4AxisObject(id: string, value: unknown): StoredTaxonomyReading | null {
  const record = asRecord(value);
  if (!record) return null;
  const probabilities = asRecord(record.probabilities);
  const types: StoredTypeReading[] = [];
  if (probabilities) {
    for (const [typeId, raw] of Object.entries(probabilities)) {
      const score = finiteNumber(raw);
      if (!typeId || score == null) continue;
      const confidence = score;
      types.push({
        id: typeId,
        score,
        confidence,
        uncertain: score < 0.5,
      });
    }
  }
  const label = text(record.label);
  const rawLabel = text(record.raw_label ?? record.rawLabel);
  const confidence = finiteNumber(record.confidence);
  const inconclusive =
    record.inconclusive === true ||
    label.toLowerCase() === "inconclusive" ||
    (confidence != null && confidence < 0.5);
  const nearest = (inconclusive ? rawLabel : label && label.toLowerCase() !== "inconclusive" ? label : rawLabel) ||
    types.slice().sort((a, b) => (b.score ?? -1) - (a.score ?? -1))[0]?.id ||
    "";
  if (!nearest && !types.length) return null;
  if (nearest && !types.some((row) => row.id === nearest)) {
    types.unshift({
      id: nearest,
      score: finiteNumber(record.confidence) ?? 1,
      confidence,
      uncertain: inconclusive,
    });
  } else if (nearest) {
    types.forEach((row) => {
      if (row.id === nearest) row.uncertain = inconclusive;
    });
  }
  return { id, types };
}

function parseAiUseValue(value: unknown): StoredTaxonomyReading[] {
  if (Array.isArray(value)) return parseStoredTaxonomies(value);
  const record = asRecord(value);
  if (!record) return [];
  const out: StoredTaxonomyReading[] = [];
  for (const id of V4_AI_AXES) {
    const parsed = parseV4AxisObject(id, record[id]);
    if (parsed) out.push(parsed);
  }
  return out;
}

function firstDefined(record: Record<string, unknown> | null, keys: readonly string[]): unknown {
  if (!record) return undefined;
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

export function storedTaxonomiesFromUnknown(value: unknown): {
  workDevelops: StoredTaxonomyReading[];
  aiUse: StoredTaxonomyReading[];
} {
  const record = asRecord(value);
  const nestedRaw = asRecord(record?.raw);
  const embedding = asRecord(record?.embedding);
  const embeddingRaw = asRecord(embedding?.raw);
  const all = parseStoredTaxonomies(
    firstDefined(record, TAXONOMY_KEYS) ??
      firstDefined(nestedRaw, TAXONOMY_KEYS) ??
      firstDefined(embedding, TAXONOMY_KEYS) ??
      firstDefined(embeddingRaw, TAXONOMY_KEYS),
  );
  const aiOnly = parseAiUseValue(
    firstDefined(record, AI_USE_KEYS) ??
      firstDefined(nestedRaw, AI_USE_KEYS) ??
      firstDefined(embedding, AI_USE_KEYS) ??
      firstDefined(embeddingRaw, AI_USE_KEYS),
  );
  const workDevelops = all.filter((row) => WORK_DEVELOPS_IDS.has(row.id));
  const fromAllAi = all.filter((row) => AI_USE_IDS.has(row.id));
  return {
    workDevelops: workDevelops.length ? workDevelops : all.filter((row) => !AI_USE_IDS.has(row.id)),
    aiUse: aiOnly.length ? aiOnly : fromAllAi,
  };
}
