/**
 * Public, bookmarkable knowledge-region demos. Only slugs in this map are
 * served; every other slug or id is 404. Payloads are visual-only.
 */

import type { ClassDriftSeries } from "@/lib/demo/class-drift";
import { ROOKMERE_ORGANIZATION_ID } from "@/lib/demo/rookmere-brand";
import { ROOKMERE_CLASS_DRIFT_SERIES } from "@/lib/demo/rookmere-class-drift";
import { withRegionModelCentroids } from "@/lib/regions/region-model-centroids";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { presentKnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";
import type {
  KnowledgeRegionDetails,
  KnowledgeRegionDetailsSample,
} from "@/lib/regions/knowledge-region-details";
import { listFlowEmbeddingsForOwner } from "@/lib/flow-embedding-store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import { FLOW_EMBEDDING_PATH_TEXT_MODEL_ID } from "@/lib/flow-embedding";
import {
  buildDataStudioProjectionView,
  studioEmbeddingVector,
  type DataStudioEmbeddingRow,
} from "@/lib/regions/knowledge-region-view";
import { knowledgeRegionFigureScreenZFromJoint } from "@/lib/regions/knowledge-region-figure-projection";
import { studioEmbeddingOrigin } from "@/lib/regions/region-simulation";
import {
  KNOWLEDGE_REGION_MAP_SIZE,
  assignNearestAiUseModel,
  knowledgeRegionUnsysDistance,
  presentKnowledgeRegionPointDistances,
} from "@/lib/regions/knowledge-region-figure";

function shortPublicId(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).slice(0, 6);
}

/** Keep simulated/AI labels; drop person names and LTI subject ids. */
export function publicRegionIdentity(
  sample: Pick<KnowledgeRegionDetailsSample, "id" | "identity" | "origin" | "pointKind">,
): string | null {
  if (sample.pointKind === "ai_use" || sample.origin === "simulated") {
    return sample.identity;
  }
  const key = String(sample.identity || sample.id || "").trim();
  if (!key) return null;
  return `Learner ${shortPublicId(key)}`;
}

/** Completed Rookmere demo parent region (University of Rookmere). */
export const ROOKMERE_PUBLIC_REGION_ID = "9a4439f3-67eb-4e77-b3d8-8a1389355056";

export { ROOKMERE_ORGANIZATION_ID };

export const PUBLIC_DEMO_REGION_SLUGS = {
  rookmere: ROOKMERE_PUBLIC_REGION_ID,
} as const;

export type PublicDemoRegionSlug = keyof typeof PUBLIC_DEMO_REGION_SLUGS;

export const PUBLIC_DEMO_REGION_PATH_PREFIX = "/demo/region";

export function publicDemoRegionPath(slug: string): string {
  return `${PUBLIC_DEMO_REGION_PATH_PREFIX}/${encodeURIComponent(String(slug || "").trim())}`;
}

export function publicRegionIdForSlug(slug: unknown): string | null {
  const key = String(slug || "")
    .trim()
    .toLowerCase();
  if (!key) return null;
  if (!Object.prototype.hasOwnProperty.call(PUBLIC_DEMO_REGION_SLUGS, key)) return null;
  return PUBLIC_DEMO_REGION_SLUGS[key as PublicDemoRegionSlug];
}

function stubEmbedding(sample: KnowledgeRegionDetailsSample): DataStudioEmbeddingRow {
  return {
    id: sample.id,
    identity: sample.identity,
    vector: [],
    raw: null,
    created_at: sample.embedding.created_at ?? null,
  };
}

/**
 * Visual-only region payload: PCA coords, cluster distances, and labels.
 * Embeddings and centroids never leave this function.
 */
export function presentVisualRegionDetails(
  details: KnowledgeRegionDetails,
  options: {
    regionPath: string;
    classDrift?: ClassDriftSeries;
    mapIdentity?: (
      sample: KnowledgeRegionDetailsSample,
    ) => string | null;
  },
): KnowledgeRegionDetails {
  const mapIdentity = options.mapIdentity ?? ((sample) => sample.identity);
  const screen = {
    width: KNOWLEDGE_REGION_MAP_SIZE,
    height: KNOWLEDGE_REGION_MAP_SIZE,
    margin: 36,
  };
  let projection: ReturnType<typeof buildDataStudioProjectionView> | null = null;
  if (details.embeddings.length) {
    try {
      projection = buildDataStudioProjectionView({
        embeddings: details.embeddings,
        regions: details.regions,
        algorithm: "pca",
        screen,
      });
    } catch {
      projection = null;
    }
  }
  const screenZ = projection
    ? knowledgeRegionFigureScreenZFromJoint({
        coords: projection.coords,
        jointVectors: [
          ...details.embeddings.map((row) => studioEmbeddingVector(row)),
          ...details.regions.map((region) =>
            Array.isArray(region.centroid) ? region.centroid : [],
          ),
        ],
      })
    : [];
  const parentOverlay = projection?.regionOverlays.find((region) => region.id === details.id);
  const aiUseClusters = details.aiUseClusters.map((cluster) => ({
    id: cluster.id,
    strategyName: cluster.strategyName,
    vector: details.regions.find((region) => region.id === cluster.id)?.centroid ?? null,
  }));
  const samples: KnowledgeRegionDetailsSample[] = details.samples.map((sample) => {
    const identity = mapIdentity(sample);
    const stub = stubEmbedding(sample);
    stub.identity = identity;
    const nearest = assignNearestAiUseModel({
      vector: sample.embedding.vector,
      nearestAiUseDistance: sample.nearestAiUseDistance,
      nearestAiUseClusterId: sample.nearestAiUseClusterId,
      nearestAiUseLabel: sample.nearestAiUseLabel,
      clusters: aiUseClusters,
    });
    const distances = presentKnowledgeRegionPointDistances({
      vector: sample.embedding.vector,
      strategyClusters: details.clusters,
      aiUseClusters: details.aiUseClusters,
      regions: details.regions,
      precomputed: sample.clusterDistances,
    });
    return {
      id: sample.id,
      identity,
      origin: sample.origin,
      pointKind: sample.pointKind,
      flow_id: null,
      run_id: null,
      source: null,
      clusterId: sample.clusterId,
      strategyId: sample.strategyId,
      strategyName: sample.strategyName,
      unsysDistance:
        sample.unsysDistance ?? knowledgeRegionUnsysDistance(sample.embedding.raw),
      nearestAiUseDistance: nearest?.distance ?? null,
      nearestAiUseClusterId: nearest?.clusterId ?? null,
      nearestAiUseLabel: nearest?.label ?? null,
      clusterDistances: distances.all.map((row) => ({
        clusterId: row.clusterId,
        label: row.label,
        distance: row.distance,
        group: row.kind,
      })),
      embedding: stub,
    };
  });

  return {
    id: details.id,
    name: details.name,
    description: null,
    createdAt: details.createdAt,
    subjectCount: samples.length,
    flows: [],
    strategies: details.strategies.map((row) => ({ id: row.name, name: row.name })),
    samplesPerStrategy: details.samplesPerStrategy,
    simulatedCount: details.simulatedCount,
    cohortCount: details.cohortCount,
    analysisCount: details.analysisCount,
    realSessionCount: details.realSessionCount,
    clusters: details.clusters.map((cluster) => ({
      id: cluster.id,
      name: cluster.strategyName,
      strategyId: cluster.strategyId,
      strategyName: cluster.strategyName,
      sampleCount: cluster.sampleCount,
    })),
    aiUseClusters: details.aiUseClusters.map((cluster) => ({
      id: cluster.id,
      name: cluster.strategyName,
      strategyId: cluster.strategyId,
      strategyName: cluster.strategyName,
      sampleCount: cluster.sampleCount,
    })),
    samples,
    embeddings: [],
    regions: [],
    regionPath: options.regionPath,
    classDrift: options.classDrift,
    visualProjection: projection
      ? {
          coords: projection.coords.map((point, index) => {
            const sample = samples.find((row) => row.id === point.id);
            return {
              id: point.id,
              screenX: point.screenX,
              screenY: point.screenY,
              screenZ: screenZ[index] ?? 0,
              identity: sample?.identity ?? point.identity,
              origin: point.origin ?? studioEmbeddingOrigin({}),
            };
          }),
          parentCenter: parentOverlay
            ? { x: parentOverlay.screenX, y: parentOverlay.screenY }
            : null,
        }
      : { coords: [], parentCenter: null },
  };
}

export function presentPublicRegionDetails(
  details: KnowledgeRegionDetails,
  slug: string,
): KnowledgeRegionDetails {
  const slugKey = String(slug || "")
    .trim()
    .toLowerCase();
  return presentVisualRegionDetails(details, {
    regionPath: publicDemoRegionPath(slugKey || slug),
    classDrift: slugKey === "rookmere" ? ROOKMERE_CLASS_DRIFT_SERIES : undefined,
    mapIdentity: publicRegionIdentity,
  });
}

const REGION_COLUMNS =
  "id, owner_user_id, organization_id, name, description, subject_count, subjects, created_at, embedding_model_id, centroid, cosine_threshold, mean_radius, verify_flow_id";

export async function loadPublicRegionDetails(
  regionId: string,
  slug: string,
): Promise<KnowledgeRegionDetails | null> {
  const id = String(regionId || "").trim();
  if (!id || !isSupabaseAdminConfigured()) return null;
  const admin = createAdminClient();
  const { data: loadedRow, error } = await admin
    .from("knowledge_regions")
    .select(REGION_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error || !loadedRow) return null;
  const [row] = await withRegionModelCentroids([loadedRow]);
  if (!row) return null;
  if (String(row.embedding_model_id || "") === FLOW_EMBEDDING_PATH_TEXT_MODEL_ID) {
    return null;
  }
  const ownerId = String(row.owner_user_id || "");
  if (!ownerId) return null;
  const { data: siblings } = await admin
    .from("knowledge_regions")
    .select(
      "id, name, description, owner_user_id, embedding_model_id, centroid, cosine_threshold, mean_radius, subject_count",
    )
    .eq("owner_user_id", ownerId);
  const stored = await listFlowEmbeddingsForOwner({
    ownerUserId: ownerId,
    flowKind: productFlowEmbeddingKind(),
  });
  const embeddings: DataStudioEmbeddingRow[] = stored.map((item) => ({
    id: item.id,
    owner_user_id: item.owner_user_id,
    flow_kind: item.flow_kind,
    flow_id: item.flow_id,
    run_id: item.run_id,
    identity: item.identity,
    vector: item.vector,
    raw: item.raw,
    embedding_model_id: item.embedding_model_id,
    created_at: item.created_at,
    source: item.source,
    link_label: item.link_label,
  }));
  const seedFlowId = String(row.verify_flow_id || "").trim();
  const ids = [
    seedFlowId,
    ...embeddings.map((item) => String(item.flow_id || "").trim()),
  ].filter(Boolean);
  const unique = [...new Set(ids)];
  const { data: flowRows } = unique.length
    ? await admin.from("verify_flows").select("id, name").in("id", unique)
    : { data: [] as Array<{ id: string; name: string }> };
  const flowNames: Record<string, string> = {};
  for (const flow of flowRows || []) {
    if (flow.id && flow.name) flowNames[String(flow.id)] = String(flow.name);
  }
  const details = presentKnowledgeRegionDetails({
    parent: row,
    clusters: await withRegionModelCentroids(siblings || []),
    embeddings,
    flowNames,
  });
  if (!details) return null;
  return presentPublicRegionDetails(details, slug);
}
