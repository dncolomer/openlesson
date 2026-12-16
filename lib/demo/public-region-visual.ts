/**
 * Visual-only public/LTI region payloads. No database clients.
 */

import type { ClassDriftSeries } from "@/lib/demo/class-drift";
import { ROOKMERE_CLASS_DRIFT_SERIES } from "@/lib/demo/rookmere-class-drift";
import type {
  KnowledgeRegionDetails,
  KnowledgeRegionDetailsSample,
} from "@/lib/regions/knowledge-region-details";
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
import { storedServiceDistanceFromUnknown } from "@/lib/readings/service-distance";
import { storedTaxonomiesFromUnknown } from "@/lib/readings/stored-taxonomies";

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
    mapIdentity?: (sample: KnowledgeRegionDetailsSample) => string | null;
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
    const storedTaxonomies = storedTaxonomiesFromUnknown(sample);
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
      unsysDistance: sample.unsysDistance ?? knowledgeRegionUnsysDistance(sample.embedding.raw),
      nearestAiUseDistance: nearest?.distance ?? null,
      nearestAiUseClusterId: nearest?.clusterId ?? null,
      nearestAiUseLabel: nearest?.label ?? null,
      clusterDistances: distances.all.map((row) => ({
        clusterId: row.clusterId,
        label: row.label,
        distance: row.distance,
        group: row.kind,
      })),
      distanceResult: sample.distanceResult ?? storedServiceDistanceFromUnknown(sample),
      taxonomies: sample.taxonomies?.length ? sample.taxonomies : storedTaxonomies.workDevelops,
      aiUseTaxonomies: sample.aiUseTaxonomies?.length
        ? sample.aiUseTaxonomies
        : storedTaxonomies.aiUse,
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
