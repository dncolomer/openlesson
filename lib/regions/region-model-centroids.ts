/**
 * Region centroids per Path model. `knowledge_regions.centroid` keeps the model it
 * was written with; other models live in `knowledge_region_centroids`. Readers get
 * the default model's centroid in the usual fields when the region has one, plus the
 * full per-model list. A region without a default-model centroid keeps its own model
 * id, so default-model comparisons skip it rather than mix spaces.
 */

import {
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_MODEL_ID,
  FLOW_EMBEDDING_PATH_MODEL_IDS,
  isFlowEmbeddingPathModelId,
  type FlowEmbeddingPathModelId,
} from "@/lib/flow-embedding";
import type { CustomVerificationModelSpec } from "@/lib/knowledge-config";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

export type RegionModelCentroid = {
  model_id: FlowEmbeddingPathModelId;
  is_default: boolean;
  dim: number;
  centroid: number[];
  cosine_threshold: number | null;
  mean_radius: number | null;
  cohort_cohesion: number | null;
  subject_count: number;
};

type RegionRowLike = {
  id?: unknown;
  embedding_model_id?: unknown;
  dim?: unknown;
  centroid?: unknown;
  cosine_threshold?: unknown;
  mean_radius?: unknown;
  cohort_cohesion?: unknown;
  subject_count?: unknown;
};

export type WithRegionModelCentroids<T> = T & { model_centroids: RegionModelCentroid[] };

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function num(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  return value === null || value === undefined || !Number.isFinite(n) ? null : n;
}

function vector(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length !== FLOW_EMBEDDING_DIM) return null;
  return value.every((n) => typeof n === "number" && Number.isFinite(n)) ? (value as number[]) : null;
}

export function regionModelCentroidFromRow(
  row: Record<string, unknown>,
  modelKey: "embedding_model_id" = "embedding_model_id",
): RegionModelCentroid | null {
  const modelId = text(row[modelKey]);
  const centroid = vector(row.centroid);
  if (!isFlowEmbeddingPathModelId(modelId) || !centroid) return null;
  return {
    model_id: modelId,
    is_default: modelId === FLOW_EMBEDDING_MODEL_ID,
    dim: num(row.dim) ?? FLOW_EMBEDDING_DIM,
    centroid,
    cosine_threshold: num(row.cosine_threshold),
    mean_radius: num(row.mean_radius),
    cohort_cohesion: num(row.cohort_cohesion),
    subject_count: Math.max(0, Math.round(num(row.subject_count) ?? 0)),
  };
}

function sortModels(list: RegionModelCentroid[]): RegionModelCentroid[] {
  const order = (id: string) => (FLOW_EMBEDDING_PATH_MODEL_IDS as readonly string[]).indexOf(id);
  return list.sort((a, b) => order(a.model_id) - order(b.model_id));
}

/** Merges stored per-model centroids into a region row; the row's own centroid wins for its model. */
export function mergeRegionModelCentroids<T extends RegionRowLike>(
  row: T,
  extra: readonly RegionModelCentroid[] = [],
): WithRegionModelCentroids<T> {
  const own = regionModelCentroidFromRow(row as Record<string, unknown>);
  const byModel = new Map<string, RegionModelCentroid>();
  for (const item of extra) byModel.set(item.model_id, item);
  if (own) byModel.set(own.model_id, own);
  const model_centroids = sortModels([...byModel.values()]);
  const preferred = byModel.get(FLOW_EMBEDDING_MODEL_ID);
  if (!preferred || text(row.embedding_model_id) === FLOW_EMBEDDING_MODEL_ID) {
    return { ...row, model_centroids };
  }
  return {
    ...row,
    embedding_model_id: preferred.model_id,
    dim: preferred.dim,
    centroid: preferred.centroid,
    cosine_threshold: preferred.cosine_threshold,
    mean_radius: preferred.mean_radius,
    cohort_cohesion: preferred.cohort_cohesion,
    subject_count: preferred.subject_count,
    model_centroids,
  };
}

const CHUNK = 200;

export async function loadRegionModelCentroids(
  ids: readonly string[],
): Promise<Map<string, RegionModelCentroid[]>> {
  const out = new Map<string, RegionModelCentroid[]>();
  const unique = [...new Set(ids.map(text).filter(Boolean))];
  if (!unique.length || !isSupabaseAdminConfigured()) return out;
  const admin = createAdminClient();
  for (let i = 0; i < unique.length; i += CHUNK) {
    const { data, error } = await admin
      .from("knowledge_region_centroids")
      .select(
        "knowledge_region_id, embedding_model_id, dim, centroid, cosine_threshold, mean_radius, cohort_cohesion, subject_count",
      )
      .in("knowledge_region_id", unique.slice(i, i + CHUNK));
    if (error) {
      console.warn("[region-model-centroids] read failed:", error.message);
      return out;
    }
    for (const item of data || []) {
      const parsed = regionModelCentroidFromRow(item as Record<string, unknown>);
      if (!parsed) continue;
      const key = String(item.knowledge_region_id);
      out.set(key, [...(out.get(key) ?? []), parsed]);
    }
  }
  return out;
}

/** Loads per-model centroids and serves the default model in the usual fields. */
export async function withRegionModelCentroids<T extends RegionRowLike>(
  rows: readonly T[],
): Promise<WithRegionModelCentroids<T>[]> {
  const extra = await loadRegionModelCentroids(rows.map((row) => text(row.id)));
  return rows.map((row) => mergeRegionModelCentroids(row, extra.get(text(row.id)) ?? []));
}

export async function saveRegionModelCentroid(
  regionId: string,
  spec: CustomVerificationModelSpec,
): Promise<void> {
  const id = text(regionId);
  const modelId = text(spec.embedding_model_id);
  if (!id || !isFlowEmbeddingPathModelId(modelId) || !isSupabaseAdminConfigured()) return;
  const { error } = await createAdminClient()
    .from("knowledge_region_centroids")
    .upsert(
      {
        knowledge_region_id: id,
        embedding_model_id: modelId,
        dim: spec.dim,
        centroid: spec.centroid as unknown as Json,
        cohort_cohesion: spec.cohort_cohesion,
        mean_radius: spec.mean_radius,
        cosine_threshold: spec.cosine_threshold,
        subject_count: spec.subject_count,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "knowledge_region_id,embedding_model_id" },
    );
  if (error) throw new Error(error.message);
}

/**
 * Public shape for API callers: one entry per stored Path model, default first.
 * Centroid vectors stay server-side, like every other vector on the API.
 */
export function presentRegionModelVersions(list: readonly RegionModelCentroid[]) {
  return list.map((item) => ({
    model_id: item.model_id,
    is_default: item.is_default,
    dim: item.dim,
    cosine_threshold: item.cosine_threshold,
    mean_radius: item.mean_radius,
    subject_count: item.subject_count,
  }));
}
