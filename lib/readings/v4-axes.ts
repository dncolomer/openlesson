/**
 * Parse v4.0.0 host_response fields without computing vectors.
 * Display Mental Model Maturity from value_band only, never band.
 */

import {
  parseStoredTaxonomies,
  storedTaxonomiesFromUnknown,
  type StoredTaxonomyReading,
  type StoredTypeReading,
} from "@/lib/readings/stored-taxonomies";
import type { StoredServiceDistanceResult } from "@/lib/readings/service-distance";

export const SKILLS_MODEL_MIN_SESSIONS = 3;
export const FLOWCFG_V4_SKILLS_MODEL_ID = "flowcfg-v4-skills";
export const FLOWCFG_V4_MODEL_VERSION = "4.0.0";

export const MENTAL_MODEL_MATURITY_BANDS = [
  "uncertain",
  "partial",
  "connected",
  "coherent",
] as const;

export type MentalModelMaturityBand = (typeof MENTAL_MODEL_MATURITY_BANDS)[number];

export const MENTAL_MODEL_MATURITY_DEFINITIONS: Record<MentalModelMaturityBand, string> = {
  uncertain: "No stable model yet",
  partial: "Isolated pieces",
  connected: "Linked across steps",
  coherent: "Unified coherent model",
};

export const MENTAL_MODEL_MATURITY_LABELS: Record<MentalModelMaturityBand, string> = {
  uncertain: "Uncertain",
  partial: "Partial",
  connected: "Connected",
  coherent: "Coherent",
};

const SOLO_VALUE_POINTS: Record<string, number> = {
  prestructural: 0,
  unistructural: 0.25,
  multistructural: 0.5,
  relational: 0.75,
  extended_abstract: 1,
};

const SKILL_FAMILY_IDS = ["solo", "bloom", "dok", "dreyfus"] as const;
const AI_AXIS_IDS = ["content", "agency", "critique"] as const;

export const SKILLS_INPUT_LABELS = {
  solo: ["prestructural", "unistructural", "multistructural", "relational", "extended_abstract"],
  bloom: ["remember", "understand", "apply", "analyse", "evaluate", "create"],
  dok: ["recall", "skills_and_concepts", "strategic_thinking", "extended_thinking"],
  dreyfus: ["novice", "advanced_beginner", "competent", "proficient", "expert"],
} as const;

export const SKILLS_INPUT_LENGTHS = {
  solo: 5,
  bloom: 6,
  dok: 4,
  dreyfus: 5,
} as const;

const SOLO_VALUE_AXIS = [0, 0.25, 0.5, 0.75, 1] as const;

export type SkillsInput = {
  solo: number[];
  bloom: number[];
  dok: number[];
  dreyfus: number[];
};

export type MentalModelMaturityReading = {
  value: number | null;
  value_band: MentalModelMaturityBand | null;
  confidence: number | null;
  inconclusive: boolean;
  definition: string | null;
};

export type SkillsModelReading = {
  status: "ready" | "insufficient_sessions" | "unavailable";
  min_sessions: typeof SKILLS_MODEL_MIN_SESSIONS;
  session_count: number;
  taxonomies: StoredTaxonomyReading[] | null;
};

export type ReferenceProximityReading = {
  cosine_similarity: number | null;
  distance: number | null;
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

function probabilityMap(value: unknown): Record<string, number> {
  const record = asRecord(value);
  if (!record) return {};
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(record)) {
    const n = finiteNumber(raw);
    if (n == null || n < 0) continue;
    out[key] = n;
  }
  return out;
}

function probabilityVector(
  value: unknown,
  labels: readonly string[],
): number[] | null {
  const length = labels.length;
  if (Array.isArray(value)) {
    if (value.length !== length) return null;
    const out: number[] = [];
    for (const raw of value) {
      const n = finiteNumber(raw);
      if (n == null || n < 0) return null;
      out.push(n);
    }
    return out;
  }
  const record = asRecord(value);
  if (!record) return null;
  const mapped = probabilityMap(record);
  return labels.map((id) => mapped[id] ?? 0);
}

function expectedValueFromSoloVector(values: number[]): number | null {
  if (values.length !== SOLO_VALUE_AXIS.length) return null;
  let weight = 0;
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    const p = values[i]!;
    if (!Number.isFinite(p) || p < 0) continue;
    weight += p;
    sum += p * SOLO_VALUE_AXIS[i]!;
  }
  if (!(weight > 0)) return null;
  return sum / weight;
}

export function mentalModelValueBand(value: number | null): MentalModelMaturityBand | null {
  if (value == null || !Number.isFinite(value)) return null;
  if (value < 0.25) return "uncertain";
  if (value < 0.5) return "partial";
  if (value < 0.75) return "connected";
  return "coherent";
}

export function mentalModelMaturityDefinition(
  band: MentalModelMaturityBand | null,
): string | null {
  return band ? MENTAL_MODEL_MATURITY_DEFINITIONS[band] : null;
}

function parseBand(value: unknown): MentalModelMaturityBand | null {
  const id = text(value).toLowerCase();
  return (MENTAL_MODEL_MATURITY_BANDS as readonly string[]).includes(id)
    ? (id as MentalModelMaturityBand)
    : null;
}

function expectedValueFromProbabilities(
  probabilities: Record<string, number>,
  points: Record<string, number>,
): number | null {
  let weight = 0;
  let sum = 0;
  for (const [id, p] of Object.entries(probabilities)) {
    const x = points[id];
    if (x == null || !Number.isFinite(p) || p < 0) continue;
    weight += p;
    sum += p * x;
  }
  if (!(weight > 0)) return null;
  return sum / weight;
}

export function mentalModelMaturityFromSolo(
  solo: StoredTaxonomyReading | null | undefined,
  probabilities?: number[] | Record<string, number>,
): MentalModelMaturityReading | null {
  const fromVector = Array.isArray(probabilities)
    ? expectedValueFromSoloVector(probabilities)
    : probabilities && Object.keys(probabilities).length
      ? expectedValueFromProbabilities(probabilities, SOLO_VALUE_POINTS)
      : null;
  const fromTypes =
    fromVector == null && solo?.types.length
      ? expectedValueFromProbabilities(
          Object.fromEntries(
            solo.types
              .filter((row) => row.score != null)
              .map((row) => [row.id, row.score as number]),
          ),
          SOLO_VALUE_POINTS,
        )
      : fromVector;
  const value = fromTypes;
  const value_band = mentalModelValueBand(value);
  if (value == null || !value_band) return null;
  return {
    value,
    value_band,
    confidence: null,
    inconclusive: false,
    definition: mentalModelMaturityDefinition(value_band),
  };
}

export function parseMentalModelMaturity(
  host: unknown,
  fallbackSolo?: StoredTaxonomyReading | null,
): MentalModelMaturityReading | null {
  const record = asRecord(host);
  const nested =
    asRecord(record?.mental_model_maturity) ??
    asRecord(record?.mentalModelMaturity) ??
    asRecord(asRecord(record?.host_response)?.mental_model_maturity);
  if (nested) {
    const value = finiteNumber(nested.value);
    const value_band = parseBand(nested.value_band) ?? mentalModelValueBand(value);
    if (value != null && value_band) {
      const confidence = finiteNumber(nested.confidence);
      const inconclusive =
        nested.inconclusive === true || (confidence != null && confidence < 0.5);
      return {
        value,
        value_band,
        confidence,
        inconclusive,
        definition: mentalModelMaturityDefinition(value_band),
      };
    }
  }
  const skills = parseSkillsInput(host);
  const solo =
    fallbackSolo ??
    storedTaxonomiesFromUnknown(host).workDevelops.find((row) => row.id === "solo") ??
    null;
  return mentalModelMaturityFromSolo(solo, skills?.solo);
}

function typesFromProbabilities(
  probabilities: Record<string, number>,
  nearestId: string | null,
  uncertain: boolean,
): StoredTypeReading[] {
  const ids = Object.keys(probabilities);
  if (!ids.length && nearestId) {
    return [{ id: nearestId, score: uncertain ? null : 1, confidence: uncertain ? 0 : 1, uncertain }];
  }
  return ids.map((id) => {
    const score = probabilities[id] ?? 0;
    const isNearest = nearestId === id;
    return {
      id,
      score,
      confidence: isNearest ? (uncertain ? score : Math.max(score, 0.5)) : score,
      uncertain: isNearest ? uncertain : score < 0.5,
    };
  });
}

export function taxonomyFromV4Axis(
  id: string,
  value: unknown,
): StoredTaxonomyReading | null {
  const record = asRecord(value);
  if (!record) return null;
  const probabilities = probabilityMap(record.probabilities);
  const rawLabel = text(record.raw_label || record.rawLabel);
  const label = text(record.label);
  const confidence = finiteNumber(record.confidence);
  const inconclusive =
    record.inconclusive === true ||
    label.toLowerCase() === "inconclusive" ||
    (confidence != null && confidence < 0.5);
  const nearestId = inconclusive
    ? rawLabel || argmaxKey(probabilities)
    : label && label.toLowerCase() !== "inconclusive"
      ? label
      : rawLabel || argmaxKey(probabilities);
  if (!nearestId && !Object.keys(probabilities).length) return null;
  return {
    id,
    types: typesFromProbabilities(probabilities, nearestId || null, inconclusive),
  };
}

function argmaxKey(probabilities: Record<string, number>): string {
  let best = "";
  let bestValue = -1;
  for (const [key, value] of Object.entries(probabilities)) {
    if (value > bestValue) {
      best = key;
      bestValue = value;
    }
  }
  return best;
}

export function parseV4AiUse(host: unknown): StoredTaxonomyReading[] {
  const record = asRecord(host);
  const nested = asRecord(record?.ai_use) ?? asRecord(record?.aiUse);
  if (!nested) return [];
  if (Array.isArray(nested)) return parseStoredTaxonomies(nested);
  const out: StoredTaxonomyReading[] = [];
  for (const id of AI_AXIS_IDS) {
    const parsed = taxonomyFromV4Axis(id, nested[id]);
    if (parsed) out.push(parsed);
  }
  return out;
}

function skillsInputFromFamilies(source: Record<string, unknown>): SkillsInput | null {
  const solo = probabilityVector(source.solo, SKILLS_INPUT_LABELS.solo);
  const bloom = probabilityVector(source.bloom, SKILLS_INPUT_LABELS.bloom);
  const dok = probabilityVector(source.dok, SKILLS_INPUT_LABELS.dok);
  const dreyfus = probabilityVector(source.dreyfus, SKILLS_INPUT_LABELS.dreyfus);
  if (!solo || !bloom || !dok || !dreyfus) return null;
  return { solo, bloom, dok, dreyfus };
}

export function parseSkillsInput(host: unknown): SkillsInput | null {
  const record = asRecord(host);
  const nested =
    asRecord(record?.skills_input) ??
    asRecord(record?.skillsInput) ??
    asRecord(asRecord(record?.host_response)?.skills_input);
  const fromHost = nested ? skillsInputFromFamilies(nested) : null;
  if (fromHost) return fromHost;
  const work = storedTaxonomiesFromUnknown(host).workDevelops;
  if (!work.length) return null;
  const maps: Record<(typeof SKILL_FAMILY_IDS)[number], Record<string, number>> = {
    solo: {},
    bloom: {},
    dok: {},
    dreyfus: {},
  };
  for (const family of work) {
    if (!(SKILL_FAMILY_IDS as readonly string[]).includes(family.id)) continue;
    const probs: Record<string, number> = {};
    for (const row of family.types) {
      if (row.score == null) continue;
      probs[row.id] = row.score;
    }
    if (family.id === "solo" || family.id === "bloom" || family.id === "dok" || family.id === "dreyfus") {
      maps[family.id] = probs;
    }
  }
  return skillsInputFromFamilies(maps);
}

export function skillsInputFromTaxonomies(taxonomies: StoredTaxonomyReading[]): SkillsInput | null {
  return parseSkillsInput({ taxonomies });
}

export function parseV4SkillTaxonomies(value: unknown): StoredTaxonomyReading[] {
  const record = asRecord(value);
  if (!record) return parseStoredTaxonomies(value);
  if (Array.isArray(record.taxonomies)) return parseStoredTaxonomies(record.taxonomies);
  const nested = asRecord(record.taxonomies) ?? record;
  const out: StoredTaxonomyReading[] = [];
  for (const id of SKILL_FAMILY_IDS) {
    const parsed = taxonomyFromV4Axis(id, nested[id]);
    if (parsed) out.push(parsed);
  }
  return out;
}

export function referenceProximityFromStored(input: {
  distanceResult?: StoredServiceDistanceResult | null;
  host?: unknown;
}): ReferenceProximityReading {
  const host = asRecord(input.host);
  const nested =
    asRecord(host?.reference_proximity) ??
    asRecord(host?.referenceProximity) ??
    asRecord(asRecord(host?.host_response)?.reference_proximity);
  const hostCosine = finiteNumber(
    nested?.cosine_similarity ?? nested?.cosineSimilarity ?? nested?.value ?? host?.reference_proximity,
  );
  const distances = input.distanceResult?.distances ?? [];
  const professor = distances.find((row) => row.reference_source === "professor") ?? distances[0];
  const pair = professor ?? input.distanceResult?.average ?? null;
  const distance = pair?.distance ?? null;
  const storedCosine = pair?.cosine_similarity ?? null;
  const cosine =
    hostCosine ??
    storedCosine ??
    (distance != null ? 1 - distance : null);
  return {
    cosine_similarity: cosine != null && Number.isFinite(cosine) ? cosine : null,
    distance,
  };
}

export function insufficientSkillsModel(sessionCount: number): SkillsModelReading {
  return {
    status: "insufficient_sessions",
    min_sessions: SKILLS_MODEL_MIN_SESSIONS,
    session_count: sessionCount,
    taxonomies: null,
  };
}

export function unavailableSkillsModel(sessionCount: number): SkillsModelReading {
  return {
    status: "unavailable",
    min_sessions: SKILLS_MODEL_MIN_SESSIONS,
    session_count: sessionCount,
    taxonomies: null,
  };
}

export function readySkillsModel(
  sessionCount: number,
  taxonomies: StoredTaxonomyReading[],
): SkillsModelReading {
  return {
    status: "ready",
    min_sessions: SKILLS_MODEL_MIN_SESSIONS,
    session_count: sessionCount,
    taxonomies,
  };
}

export function parseSkillsModelPayload(
  payload: unknown,
  sessionCount: number,
): SkillsModelReading {
  const record = asRecord(payload);
  const status = text(record?.status);
  const count = finiteNumber(record?.session_count) ?? sessionCount;
  if (status === "insufficient_sessions" || count < SKILLS_MODEL_MIN_SESSIONS) {
    return insufficientSkillsModel(count);
  }
  const taxonomies = parseV4SkillTaxonomies(record);
  if (status === "ready" || taxonomies.length) {
    return readySkillsModel(count, taxonomies);
  }
  return unavailableSkillsModel(count);
}

export function skillsModelUnlockCopy(reading: SkillsModelReading | null | undefined): string {
  const count = reading?.session_count ?? 0;
  const min = reading?.min_sessions ?? SKILLS_MODEL_MIN_SESSIONS;
  if (reading?.status === "unavailable" && count >= min) {
    return "Skills Model temporarily unavailable";
  }
  return `Unlocked at ${min}+ sessions (${count}/${min})`;
}
