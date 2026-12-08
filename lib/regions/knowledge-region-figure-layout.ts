import { recoverFlowEmbeddingRaw } from "@/lib/flow-embedding";
import { l2Distance } from "@/lib/knowledge-config/math";
import { formatStudioHighDimDistance } from "@/lib/regions/knowledge-region-view";
import type { KnowledgeRegionPolarGrid } from "@/lib/regions/knowledge-region-figure-geometry";
import type {
  KnowledgeRegionFigurePoint,
  KnowledgeRegionQuadrantSection,
} from "@/lib/regions/knowledge-region-figure";

const CLUSTER_COLORS = [
  "#6ea8de",
  "#d4a373",
  "#8ab17d",
  "#b58db6",
  "#c48b6a",
  "#78a6a3",
] as const;

export function knowledgeRegionAiUseColor(index: number): string {
  return CLUSTER_COLORS[((index % CLUSTER_COLORS.length) + CLUSTER_COLORS.length) % CLUSTER_COLORS.length]!;
}

function clusterColor(index: number): string {
  return knowledgeRegionAiUseColor(index);
}

export function knowledgeRegionUnsysDistance(raw: unknown): number | null {
  const recovered = recoverFlowEmbeddingRaw(raw);
  const nested =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as { projectedPolicy?: { distance?: unknown }; raw?: { projectedPolicy?: { distance?: unknown } } })
      : null;
  const distance = Number(
    recovered?.projectedPolicy?.distance ??
      nested?.projectedPolicy?.distance ??
      nested?.raw?.projectedPolicy?.distance,
  );
  return Number.isFinite(distance) ? distance : null;
}

function unitHash(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function pieSlicePath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
): string {
  const sweep = endAngle - startAngle;
  if (sweep >= Math.PI * 2 - 1e-6) {
    return `M ${cx - radius} ${cy} a ${radius} ${radius} 0 1 1 ${radius * 2} 0 a ${radius} ${radius} 0 1 1 ${-radius * 2} 0 Z`;
  }
  const x0 = cx + Math.cos(startAngle) * radius;
  const y0 = cy + Math.sin(startAngle) * radius;
  const x1 = cx + Math.cos(endAngle) * radius;
  const y1 = cy + Math.sin(endAngle) * radius;
  const large = sweep > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x0} ${y0} A ${radius} ${radius} 0 ${large} 1 ${x1} ${y1} Z`;
}

function nearestClusterByVector(
  vector: number[] | null | undefined,
  clusters: readonly { id: string; vector?: number[] | null }[],
): string | null {
  const v = Array.isArray(vector) ? vector : [];
  let best: { id: string; distance: number } | null = null;
  for (const cluster of clusters) {
    const centroid = cluster.vector;
    if (!Array.isArray(centroid) || !centroid.length || centroid.length !== v.length) continue;
    const distance = l2Distance(v, centroid);
    if (!Number.isFinite(distance)) continue;
    if (!best || distance < best.distance) best = { id: cluster.id, distance };
  }
  return best?.id ?? null;
}

export function placeKnowledgeRegionQuadrantPoints(input: {
  points: readonly KnowledgeRegionFigurePoint[];
  clusters: readonly {
    id: string;
    strategyName: string;
    vector?: number[] | null;
    color?: string;
    colorIndex?: number;
  }[];
  map: { cx: number; cy: number; radius: number };
}): {
  placed: Map<
    string,
    { x: number; y: number; clusterId: string | null; unsysDistance: number | null; angle: number; radius: number }
  >;
  sections: KnowledgeRegionQuadrantSection[];
  spokes: KnowledgeRegionPolarGrid["spokes"];
} {
  const { cx, cy, radius } = input.map;
  const n = input.clusters.length;
  const start = -Math.PI / 2;
  const sweep = n > 0 ? (Math.PI * 2) / n : Math.PI * 2;
  const sections: KnowledgeRegionQuadrantSection[] = input.clusters.map((cluster, index) => {
    const startAngle = start + index * sweep;
    const endAngle = start + (index + 1) * sweep;
    const midAngle = startAngle + sweep / 2;
    return {
      clusterId: cluster.id,
      label: cluster.strategyName,
      color: cluster.color ?? clusterColor(cluster.colorIndex ?? index),
      startAngle,
      endAngle,
      midAngle,
      path: pieSlicePath(cx, cy, radius, startAngle, endAngle),
    };
  });
  const spokes: KnowledgeRegionPolarGrid["spokes"] = sections.map((section) => ({
    x1: cx,
    y1: cy,
    x2: cx + Math.cos(section.startAngle) * radius,
    y2: cy + Math.sin(section.startAngle) * radius,
  }));
  const scored = input.points
    .map((point) => point.unsysDistance)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0);
  const maxDistance = scored.length ? Math.max(...scored) : 0;
  const inner = radius * 0.12;
  const outer = radius * 0.86;
  const placed = new Map<
    string,
    { x: number; y: number; clusterId: string | null; unsysDistance: number | null; angle: number; radius: number }
  >();
  for (const point of input.points) {
    const clusterId =
      nearestClusterByVector(point.vector, input.clusters) ||
      (point.clusterId && input.clusters.some((cluster) => cluster.id === point.clusterId)
        ? point.clusterId
        : null);
    const section = clusterId
      ? sections.find((row) => row.clusterId === clusterId) ?? null
      : null;
    const unsysDistance =
      typeof point.unsysDistance === "number" && Number.isFinite(point.unsysDistance)
        ? Math.max(0, point.unsysDistance)
        : null;
    const t =
      unsysDistance == null ? 0.5 : maxDistance > 1e-9 ? Math.min(1, unsysDistance / maxDistance) : 0;
    const r = inner + t * (outer - inner);
    const jitter = (unitHash(point.id) - 0.5) * sweep * 0.55;
    const angle = section ? section.midAngle + jitter : start;
    placed.set(point.id, {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      clusterId,
      unsysDistance,
      angle,
      radius: r,
    });
  }
  return { placed, sections, spokes };
}

export const DEFAULT_AI_USE_THRESHOLD = 0.35;

export type AiUseModelAssignment = {
  clusterId: string;
  label: string;
  distance: number;
};

/** Shared polar radius: 0 = on the cluster centre, 1 = far edge. */
export function normalizeAiUseRadius(
  distance: number | null | undefined,
  scale: number,
): number {
  if (typeof distance !== "number" || !Number.isFinite(distance) || distance < 0) return 1;
  if (!Number.isFinite(scale) || scale <= 1e-12) return 0;
  return Math.min(1, distance / scale);
}

/** One L2 scale for every sector: max observed distance, at least the threshold. */
export function aiUseRadiusScale(
  distances: readonly number[],
  threshold = 0,
): number {
  let max = 0;
  for (const value of distances) {
    if (Number.isFinite(value) && value > max) max = value;
  }
  const ring = Number.isFinite(threshold) && threshold > 0 ? threshold : 0;
  return Math.max(max, ring, 1e-6);
}

export function nearestAiUseClusterDistance(input: {
  vector: number[] | null | undefined;
  clusters: readonly { id: string; strategyName: string; vector?: number[] | null }[];
}): (AiUseModelAssignment & { formatted: string }) | null {
  const vector = Array.isArray(input.vector) ? input.vector : [];
  let best: AiUseModelAssignment | null = null;
  for (const cluster of input.clusters) {
    const centroid = cluster.vector;
    if (!Array.isArray(centroid) || centroid.length !== vector.length || !vector.length) continue;
    const distance = l2Distance(vector, centroid);
    if (!Number.isFinite(distance)) continue;
    if (!best || distance < best.distance) {
      best = { clusterId: cluster.id, label: cluster.strategyName, distance };
    }
  }
  if (!best) return null;
  return { ...best, formatted: formatStudioHighDimDistance(best.distance) };
}

/**
 * Nearest AI-use catalog cluster. Prefers precomputed L2 (public payloads have
 * no vectors); otherwise uses the same embedding L2 as the full-space plot.
 */
export function assignNearestAiUseModel(input: {
  vector?: number[] | null;
  nearestAiUseDistance?: number | null;
  nearestAiUseClusterId?: string | null;
  nearestAiUseLabel?: string | null;
  clusters: readonly { id: string; strategyName: string; vector?: number[] | null }[];
}): AiUseModelAssignment | null {
  const clusters = input.clusters;
  const precomputed =
    typeof input.nearestAiUseDistance === "number" && Number.isFinite(input.nearestAiUseDistance)
      ? Math.max(0, input.nearestAiUseDistance)
      : null;
  const byId = String(input.nearestAiUseClusterId || "").trim();
  const byLabel = String(input.nearestAiUseLabel || "").trim();
  if (precomputed != null) {
    const cluster =
      (byId && clusters.find((row) => row.id === byId)) ||
      (byLabel && clusters.find((row) => row.strategyName === byLabel)) ||
      null;
    if (cluster) {
      return { clusterId: cluster.id, label: cluster.strategyName, distance: precomputed };
    }
  }
  const fromVector = nearestAiUseClusterDistance({
    vector: input.vector,
    clusters,
  });
  if (fromVector) {
    return {
      clusterId: fromVector.clusterId,
      label: fromVector.label,
      distance: fromVector.distance,
    };
  }
  if (precomputed != null && clusters.length === 1) {
    const only = clusters[0]!;
    return { clusterId: only.id, label: only.strategyName, distance: precomputed };
  }
  return null;
}

export type KnowledgeRegionAiUsePlacedPoint = {
  x: number;
  y: number;
  clusterId: string | null;
  unsysDistance: number | null;
  angle: number;
  radius: number;
  nearestAiUseLabel: string | null;
  nearestAiUseDistance: number | null;
  closeToAiUse: boolean;
};

export function placeKnowledgeRegionAiUsePoints(input: {
  points: readonly KnowledgeRegionFigurePoint[];
  clusters: readonly { id: string; strategyName: string; vector?: number[] | null; color?: string }[];
  threshold: number;
  map: { cx: number; cy: number; radius: number };
}): {
  placed: Map<string, KnowledgeRegionAiUsePlacedPoint>;
  sections: KnowledgeRegionQuadrantSection[];
  spokes: KnowledgeRegionPolarGrid["spokes"];
  scale: number;
  threshold: number;
  thresholdRadius: number;
  inner: number;
  outer: number;
} {
  const { cx, cy, radius } = input.map;
  const n = input.clusters.length;
  const start = -Math.PI / 2;
  const sweep = n > 0 ? (Math.PI * 2) / n : Math.PI * 2;
  const sections: KnowledgeRegionQuadrantSection[] = input.clusters.map((cluster, index) => {
    const startAngle = start + index * sweep;
    const endAngle = start + (index + 1) * sweep;
    const midAngle = startAngle + sweep / 2;
    return {
      clusterId: cluster.id,
      label: cluster.strategyName,
      color: cluster.color ?? clusterColor(index),
      startAngle,
      endAngle,
      midAngle,
      path: pieSlicePath(cx, cy, radius, startAngle, endAngle),
    };
  });
  const spokes: KnowledgeRegionPolarGrid["spokes"] = sections.map((section) => ({
    x1: cx,
    y1: cy,
    x2: cx + Math.cos(section.startAngle) * radius,
    y2: cy + Math.sin(section.startAngle) * radius,
  }));
  const assignments = new Map<string, AiUseModelAssignment | null>();
  const distances: number[] = [];
  for (const point of input.points) {
    const assigned = assignNearestAiUseModel({
      vector: point.vector,
      nearestAiUseDistance: point.nearestAiUseDistance,
      nearestAiUseClusterId: point.nearestAiUseClusterId,
      nearestAiUseLabel: point.nearestAiUseLabel,
      clusters: input.clusters,
    });
    assignments.set(point.id, assigned);
    if (assigned) distances.push(assigned.distance);
  }
  const threshold =
    typeof input.threshold === "number" && Number.isFinite(input.threshold)
      ? Math.max(0, input.threshold)
      : DEFAULT_AI_USE_THRESHOLD;
  const scale = aiUseRadiusScale(distances, threshold);
  const inner = radius * 0.08;
  const outer = radius * 0.9;
  const thresholdT = normalizeAiUseRadius(threshold, scale);
  const thresholdRadius = inner + thresholdT * (outer - inner);
  const placed = new Map<string, KnowledgeRegionAiUsePlacedPoint>();
  for (const point of input.points) {
    const assigned = assignments.get(point.id) ?? null;
    const section = assigned
      ? sections.find((row) => row.clusterId === assigned.clusterId) ?? null
      : null;
    const distance = assigned?.distance ?? null;
    const closeToAiUse = distance != null && distance <= threshold;
    const t = normalizeAiUseRadius(distance, scale);
    const r = inner + t * (outer - inner);
    const jitter = (unitHash(point.id) - 0.5) * sweep * 0.55;
    const angle = section ? section.midAngle + jitter : start;
    const unsysDistance =
      typeof point.unsysDistance === "number" && Number.isFinite(point.unsysDistance)
        ? Math.max(0, point.unsysDistance)
        : null;
    placed.set(point.id, {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      clusterId: assigned?.clusterId ?? null,
      unsysDistance,
      angle,
      radius: r,
      nearestAiUseLabel: assigned?.label ?? null,
      nearestAiUseDistance: distance,
      closeToAiUse,
    });
  }
  return {
    placed,
    sections,
    spokes,
    scale,
    threshold,
    thresholdRadius,
    inner,
    outer,
  };
}

export function defaultAiUseThreshold(distances: readonly number[]): number {
  const values = distances.filter((value) => Number.isFinite(value) && value >= 0).sort((a, b) => a - b);
  if (!values.length) return 0.35;
  const mid = values[Math.floor(values.length / 2)]!;
  return mid;
}
