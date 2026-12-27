/**
 * Product readings from stored POST /v1/problems/{id}/distance copies
 * and v3 model taxonomies. Never computes tree-mismatch.
 */

import {
  FLOW_EMBEDDING_V3_AIUSE_MODEL_ID,
  FLOW_EMBEDDING_V3_SKILL_MODEL_ID,
} from "@/lib/flow-embedding";
import {
  mergeTree,
  parseStoredServiceDistanceResult,
  parseStoredUncertaintyTree,
  type StoredServiceDistanceResult,
} from "@/lib/readings/service-distance";
import {
  storedTaxonomiesFromUnknown,
  type StoredTaxonomyReading,
} from "@/lib/readings/stored-taxonomies";
import {
  parseMentalModelMaturity,
  parseSkillsInput,
  parseV4AiUse,
  referenceProximityFromStored,
  type MentalModelMaturityReading,
  type ReferenceProximityReading,
  type SkillsInput,
} from "@/lib/readings/v4-axes";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";
import {
  listSessionV3CopiesForEmbeddings,
  type SessionV3ModelEmbeddingRow,
  type SessionV3ReferenceDistanceRow,
  type SessionV3EmbeddingJobRow,
} from "@/lib/session-v3-embedding-jobs";

export type StoredSessionReading = {
  distanceResult: StoredServiceDistanceResult | null;
  taxonomies: StoredTaxonomyReading[];
  aiUseTaxonomies: StoredTaxonomyReading[];
  mentalModelMaturity: MentalModelMaturityReading | null;
  skillsInput: SkillsInput | null;
  referenceProximity: ReferenceProximityReading;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function hasProfessor(result: StoredServiceDistanceResult | null): boolean {
  return Boolean(result?.distances.some((row) => row.reference_source === "professor"));
}

function pickStoredDistance(input: {
  distances: SessionV3ReferenceDistanceRow[];
  jobs: SessionV3EmbeddingJobRow[];
}): StoredServiceDistanceResult | null {
  const candidates: { model: string; createdAt: string; parsed: StoredServiceDistanceResult }[] = [];
  for (const row of input.distances) {
    const parsed = parseStoredServiceDistanceResult(row.result);
    if (!parsed) continue;
    candidates.push({
      model: row.embedding_model_id,
      createdAt: row.created_at,
      parsed,
    });
  }
  if (!candidates.length) {
    for (const job of input.jobs) {
      if (job.distance_status && job.distance_status !== "stored") continue;
      const parsed = parseStoredServiceDistanceResult(job.distance_response);
      if (!parsed) continue;
      candidates.push({
        model: job.embedding_model_id,
        createdAt: job.updated_at || job.created_at,
        parsed,
      });
    }
  }
  candidates.sort((a, b) => {
    const aProf = hasProfessor(a.parsed) ? 0 : 1;
    const bProf = hasProfessor(b.parsed) ? 0 : 1;
    if (aProf !== bProf) return aProf - bProf;
    const aSkill = a.model === FLOW_EMBEDDING_V3_SKILL_MODEL_ID ? 0 : 1;
    const bSkill = b.model === FLOW_EMBEDDING_V3_SKILL_MODEL_ID ? 0 : 1;
    if (aSkill !== bSkill) return aSkill - bSkill;
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
  let picked: StoredServiceDistanceResult | null = candidates[0]?.parsed ?? null;
  if (picked?.uncertainty_tree) return picked;
  for (const job of input.jobs) {
    const returned = asRecord(job.uncertainty_tree)?.returned;
    const tree =
      parseStoredUncertaintyTree({ uncertainty_tree: returned }) ??
      parseStoredUncertaintyTree(job.uncertainty_tree);
    picked = mergeTree(picked, tree);
    if (picked?.uncertainty_tree) break;
  }
  return picked;
}

function taxonomiesFromModelRow(row: SessionV3ModelEmbeddingRow): {
  workDevelops: StoredTaxonomyReading[];
  aiUse: StoredTaxonomyReading[];
  host: Record<string, unknown> | null;
} {
  const host = asRecord(row.host_response);
  const parsed = storedTaxonomiesFromUnknown({
    taxonomies: row.taxonomies ?? host?.taxonomies,
    ai_use_taxonomies: host?.ai_use_taxonomies ?? host?.aiUseTaxonomies,
    ai_use: host?.ai_use ?? host?.aiUse,
    ...host,
  });
  const v4Ai = parseV4AiUse(host);
  return {
    workDevelops: parsed.workDevelops,
    aiUse: v4Ai.length ? v4Ai : parsed.aiUse,
    host,
  };
}

function pickTaxonomies(rows: SessionV3ModelEmbeddingRow[]): {
  taxonomies: StoredTaxonomyReading[];
  aiUseTaxonomies: StoredTaxonomyReading[];
  host: Record<string, unknown> | null;
} {
  let taxonomies: StoredTaxonomyReading[] = [];
  let aiUseTaxonomies: StoredTaxonomyReading[] = [];
  let host: Record<string, unknown> | null = null;
  for (const row of rows) {
    const parsed = taxonomiesFromModelRow(row);
    if (parsed.host) host = { ...(host ?? {}), ...parsed.host };
    if (row.embedding_model_id === FLOW_EMBEDDING_V3_SKILL_MODEL_ID) {
      if (parsed.workDevelops.length) taxonomies = parsed.workDevelops;
      else if (parsed.aiUse.length === 0) {
        const fallback = storedTaxonomiesFromUnknown({ taxonomies: row.taxonomies }).workDevelops;
        if (fallback.length) taxonomies = fallback;
      }
    }
    if (row.embedding_model_id === FLOW_EMBEDDING_V3_AIUSE_MODEL_ID) {
      if (parsed.aiUse.length) aiUseTaxonomies = parsed.aiUse;
      else if (parsed.workDevelops.length) aiUseTaxonomies = parsed.workDevelops;
    }
  }
  if (!taxonomies.length || !aiUseTaxonomies.length) {
    for (const row of rows) {
      const parsed = taxonomiesFromModelRow(row);
      if (!taxonomies.length && parsed.workDevelops.length) taxonomies = parsed.workDevelops;
      if (!aiUseTaxonomies.length && parsed.aiUse.length) aiUseTaxonomies = parsed.aiUse;
    }
  }
  return { taxonomies, aiUseTaxonomies, host };
}

export async function storedReadingsBySessionEmbeddingId(
  sessionEmbeddingIds: readonly string[],
): Promise<Map<string, StoredSessionReading>> {
  const copies = await listSessionV3CopiesForEmbeddings(sessionEmbeddingIds);
  const ids = new Set(sessionEmbeddingIds.map((id) => String(id || "").trim()).filter(Boolean));
  const out = new Map<string, StoredSessionReading>();
  for (const id of ids) {
    const distances = copies.distances.filter((row) => row.session_embedding_id === id);
    const jobs = copies.jobs.filter((row) => row.session_embedding_id === id);
    const embeddings = copies.embeddings.filter((row) => row.session_embedding_id === id);
    const taxonomies = pickTaxonomies(embeddings);
    const distanceResult = pickStoredDistance({ distances, jobs });
    const host = taxonomies.host;
    const solo = taxonomies.taxonomies.find((row) => row.id === "solo") ?? null;
    out.set(id, {
      distanceResult,
      taxonomies: taxonomies.taxonomies,
      aiUseTaxonomies: taxonomies.aiUseTaxonomies,
      mentalModelMaturity: parseMentalModelMaturity(host, solo),
      skillsInput: parseSkillsInput(host ?? { taxonomies: taxonomies.taxonomies }),
      referenceProximity: referenceProximityFromStored({ distanceResult, host }),
    });
  }
  return out;
}

function overlayStoredSessionReadings<T extends {
  id: string;
  distanceResult?: StoredServiceDistanceResult | null;
  taxonomies?: StoredTaxonomyReading[] | null;
  aiUseTaxonomies?: StoredTaxonomyReading[] | null;
  mentalModelMaturity?: MentalModelMaturityReading | null;
  skillsInput?: SkillsInput | null;
  referenceProximity?: ReferenceProximityReading | null;
}>(rows: T[], readings: Map<string, StoredSessionReading>): T[] {
  return rows.map((row) => {
    const stored = readings.get(row.id);
    if (!stored) return row;
    return {
      ...row,
      distanceResult: stored.distanceResult ?? row.distanceResult ?? null,
      taxonomies: stored.taxonomies.length ? stored.taxonomies : row.taxonomies,
      aiUseTaxonomies: stored.aiUseTaxonomies.length ? stored.aiUseTaxonomies : row.aiUseTaxonomies,
      mentalModelMaturity: stored.mentalModelMaturity ?? row.mentalModelMaturity ?? null,
      skillsInput: stored.skillsInput ?? row.skillsInput ?? null,
      referenceProximity: stored.referenceProximity.cosine_similarity != null
        ? stored.referenceProximity
        : row.referenceProximity ?? stored.referenceProximity,
    };
  });
}

export function overlayStoredReadingsOnRegion(
  details: KnowledgeRegionDetails,
  readings: Map<string, StoredSessionReading>,
): KnowledgeRegionDetails {
  return {
    ...details,
    samples: overlayStoredSessionReadings(details.samples, readings),
  };
}
