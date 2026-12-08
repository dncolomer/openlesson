/**
 * Circular 2D embedding map for a single knowledge region: polar grid,
 * nested density contours, mixed glyphs, centroid marks, distance rays,
 * identity paths, and a quadrant view that slices the disk by nearest
 * simulation cluster and radii by unsys distance.
 */

import {
  formatStudioHighDimDistance,
  studioPointInsideHighDimRegion,
  STUDIO_HUMAN_FILL,
  STUDIO_SIMULATED_FILL,
} from "@/lib/regions/knowledge-region-view";
import type { RegionCentroidInput } from "@/lib/knowledge-config";
import { l2Distance } from "@/lib/knowledge-config/math";
import { flowLinkDefinesReference, flowLinkIsAiUse, normalizeFlowLinkLabel } from "@/lib/protocols/flow-link-labels";
import {
  isAiUseIdentity,
  type StudioEmbeddingOrigin,
} from "@/lib/regions/region-simulation";
import {
  knowledgeRegionUnsysDistance,
  placeKnowledgeRegionQuadrantPoints,
  nearestAiUseClusterDistance,
  placeKnowledgeRegionAiUsePoints,
  defaultAiUseThreshold,
  assignNearestAiUseModel,
  normalizeAiUseRadius,
  aiUseRadiusScale,
  DEFAULT_AI_USE_THRESHOLD,
  knowledgeRegionAiUseColor,
} from "@/lib/regions/knowledge-region-figure-layout";

import {
  KNOWLEDGE_REGION_MAP_CENTER,
  KNOWLEDGE_REGION_MAP_RADIUS,
  KNOWLEDGE_REGION_MAP_SIZE,
  KNOWLEDGE_REGION_FIGURE_ZOOM_FIT,
  KNOWLEDGE_REGION_FIGURE_ZOOM_MIN,
  KNOWLEDGE_REGION_FIGURE_ZOOM_MAX,
  KNOWLEDGE_REGION_FIGURE_ZOOM_STEP,
  KNOWLEDGE_REGION_FIGURE_FOCUS_PAD,
  KNOWLEDGE_REGION_FIGURE_FOCUS_MIN_SPAN,
  KNOWLEDGE_REGION_FIGURE_LABEL_PAD,
  KNOWLEDGE_REGION_FIGURE_LABEL_GLYPH_RADIUS,
  KNOWLEDGE_REGION_FIGURE_LABEL_MIN_SEGMENT,
  KNOWLEDGE_REGION_FIGURE_HIT_PX,
  KNOWLEDGE_REGION_FIGURE_CLICK_PX,
  KNOWLEDGE_REGION_FIGURE_WHEEL_SCALE,
  KNOWLEDGE_REGION_FIGURE_CAMERA_EASE,
  clampKnowledgeRegionFigureZoom,
  knowledgeRegionFigureZoomIn,
  knowledgeRegionFigureZoomOut,
  clampKnowledgeRegionFigurePan,
  knowledgeRegionFigureViewBox,
  knowledgeRegionFigureClientToMap,
  knowledgeRegionFigureZoomFromWheel,
  knowledgeRegionFigureZoomToward,
  knowledgeRegionFigureLerpCamera,
  knowledgeRegionFigureHitRadius,
  knowledgeRegionFigureHitTest,
  knowledgeRegionFigurePointerIsClick,
  knowledgeRegionFigureTooltipOffset,
  knowledgeRegionFigureFocusOnPoints,
  knowledgeRegionFigureLabelScale,
  knowledgeRegionFigureLabelTransform,
  knowledgeRegionFigureOverviewLabels,
  knowledgeRegionFigureShowSegmentLabel,
  knowledgeRegionFigureLabelOffset,
  knowledgeRegionFigureStepLabelOffset,
  type KnowledgeRegionFigureCamera,
} from "@/lib/regions/knowledge-region-figure-viewport";
import {
  blobPathFromPoints,
  convexHull,
  densityContourPaths,
  densityContourRings,
  diamondGlyphPoints,
  knowledgeRegionPolarGrid,
  type KnowledgeRegionPolarGrid,
} from "@/lib/regions/knowledge-region-figure-geometry";
import {
  knowledgeRegionFigureProjectionCoords,
  parseKnowledgeRegionFigureProjection,
  type KnowledgeRegionFigureProjection,
} from "@/lib/regions/knowledge-region-figure-projection";

export {
  KNOWLEDGE_REGION_MAP_CENTER,
  KNOWLEDGE_REGION_MAP_RADIUS,
  KNOWLEDGE_REGION_MAP_SIZE,
  KNOWLEDGE_REGION_FIGURE_ZOOM_FIT,
  KNOWLEDGE_REGION_FIGURE_ZOOM_MIN,
  KNOWLEDGE_REGION_FIGURE_ZOOM_MAX,
  KNOWLEDGE_REGION_FIGURE_ZOOM_STEP,
  KNOWLEDGE_REGION_FIGURE_FOCUS_PAD,
  KNOWLEDGE_REGION_FIGURE_FOCUS_MIN_SPAN,
  KNOWLEDGE_REGION_FIGURE_LABEL_PAD,
  KNOWLEDGE_REGION_FIGURE_LABEL_GLYPH_RADIUS,
  KNOWLEDGE_REGION_FIGURE_LABEL_MIN_SEGMENT,
  KNOWLEDGE_REGION_FIGURE_HIT_PX,
  KNOWLEDGE_REGION_FIGURE_CLICK_PX,
  KNOWLEDGE_REGION_FIGURE_WHEEL_SCALE,
  KNOWLEDGE_REGION_FIGURE_CAMERA_EASE,
  clampKnowledgeRegionFigureZoom,
  knowledgeRegionFigureZoomIn,
  knowledgeRegionFigureZoomOut,
  clampKnowledgeRegionFigurePan,
  knowledgeRegionFigureViewBox,
  knowledgeRegionFigureClientToMap,
  knowledgeRegionFigureZoomFromWheel,
  knowledgeRegionFigureZoomToward,
  knowledgeRegionFigureLerpCamera,
  knowledgeRegionFigureHitRadius,
  knowledgeRegionFigureHitTest,
  knowledgeRegionFigurePointerIsClick,
  knowledgeRegionFigureTooltipOffset,
  knowledgeRegionFigureFocusOnPoints,
  type KnowledgeRegionFigureCamera,
  knowledgeRegionFigureLabelScale,
  knowledgeRegionFigureLabelTransform,
  knowledgeRegionFigureOverviewLabels,
  knowledgeRegionFigureShowSegmentLabel,
  knowledgeRegionFigureLabelOffset,
  knowledgeRegionFigureStepLabelOffset,
  blobPathFromPoints,
  convexHull,
  densityContourPaths,
  densityContourRings,
  diamondGlyphPoints,
  knowledgeRegionPolarGrid,
  type KnowledgeRegionPolarGrid,
};

export {
  knowledgeRegionFigureProjectionCoords,
  parseKnowledgeRegionFigureProjection,
  KNOWLEDGE_REGION_FIGURE_PROJECTION_IDS,
  KNOWLEDGE_REGION_FIGURE_PROJECTION_OPTIONS,
  KNOWLEDGE_REGION_FIGURE_PROJECTION_EASE,
  type KnowledgeRegionFigureProjection,
} from "@/lib/regions/knowledge-region-figure-projection";

export const KNOWLEDGE_REGION_CLUSTER_COLORS = [
  "#b7d6f4",
  "#6ea8de",
  "#3d6fad",
] as const;

export const KNOWLEDGE_REGION_ANALYSIS_FILL = "#cbb8a0";

export type KnowledgeRegionPointKind = "simulated" | "cohort" | "analysis" | "ai_use";

export type KnowledgeRegionGlyphKind =
  | "filled-circle"
  | "open-circle"
  | "diamond"
  | "open-diamond";

export type KnowledgeRegionFigureSpace = "full" | "quadrant" | "ai_use";
export type KnowledgeRegionFigureTrack = "individual" | "path";
export type KnowledgeRegionFigureMode =
  | "individual"
  | "path"
  | "quadrant"
  | "quadrant-path"
  | "ai_use"
  | "ai_use-path";

export function parseKnowledgeRegionFigureSpace(value: unknown): KnowledgeRegionFigureSpace {
  if (value === "quadrant") return "quadrant";
  if (value === "ai_use") return "ai_use";
  return "full";
}

export function parseKnowledgeRegionFigureTrack(value: unknown): KnowledgeRegionFigureTrack {
  return value === "path" ? "path" : "individual";
}

export function knowledgeRegionFigureSpace(mode: KnowledgeRegionFigureMode): KnowledgeRegionFigureSpace {
  if (mode === "quadrant" || mode === "quadrant-path") return "quadrant";
  if (mode === "ai_use" || mode === "ai_use-path") return "ai_use";
  return "full";
}

export function knowledgeRegionFigureTrack(mode: KnowledgeRegionFigureMode): KnowledgeRegionFigureTrack {
  return mode === "path" || mode === "quadrant-path" || mode === "ai_use-path" ? "path" : "individual";
}

export function knowledgeRegionFigureShowDistanceLines(input: {
  space?: KnowledgeRegionFigureSpace | string | null;
  mode?: KnowledgeRegionFigureMode | string | null;
  enabled?: boolean;
}): boolean {
  if (input.enabled === false) return false;
  const space = input.space
    ? parseKnowledgeRegionFigureSpace(input.space)
    : knowledgeRegionFigureSpace(parseKnowledgeRegionFigureMode(input.mode));
  return space === "full";
}

export function knowledgeRegionFigureMode(
  space: KnowledgeRegionFigureSpace,
  track: KnowledgeRegionFigureTrack,
): KnowledgeRegionFigureMode {
  if (space === "quadrant") return track === "path" ? "quadrant-path" : "quadrant";
  if (space === "ai_use") return track === "path" ? "ai_use-path" : "ai_use";
  return track === "path" ? "path" : "individual";
}

export function parseKnowledgeRegionFigureMode(value: unknown): KnowledgeRegionFigureMode {
  if (value === "path") return "path";
  if (value === "quadrant") return "quadrant";
  if (value === "quadrant-path") return "quadrant-path";
  if (value === "ai_use") return "ai_use";
  if (value === "ai_use-path") return "ai_use-path";
  return "individual";
}

export function knowledgeRegionIdentityKey(point: {
  id?: string | null;
  identity?: string | null;
}): string {
  const identity = String(point.identity || "").trim();
  if (identity) return identity;
  return String(point.id || "").trim();
}

export type KnowledgeRegionFigurePoint = {
  id: string;
  x: number;
  y: number;
  z?: number;
  origin: StudioEmbeddingOrigin;
  pointKind?: KnowledgeRegionPointKind;
  clusterId: string | null;
  strategyClusterId?: string | null;
  identity: string | null;
  vector?: number[] | null;
  createdAt?: string | null;
  unsysDistance?: number | null;
  nearestAiUseDistance?: number | null;
  nearestAiUseClusterId?: string | null;
  nearestAiUseLabel?: string | null;
};

export type KnowledgeRegionContour = {
  clusterId: string;
  level: number;
  path: string;
  color: string;
};

export type KnowledgeRegionGlyph = {
  id: string;
  x: number;
  y: number;
  origin: StudioEmbeddingOrigin;
  pointKind: KnowledgeRegionPointKind;
  clusterId: string | null;
  identity: string | null;
  glyph: KnowledgeRegionGlyphKind;
  stray: boolean;
  nearestAiUseLabel?: string | null;
  nearestAiUseDistance?: number | null;
  closeToAiUse?: boolean;
};

export type KnowledgeRegionBadge = {
  id: string;
  kind: "cluster" | "focus";
  label: string;
  x: number;
  y: number;
  width: number;
  color: string;
};

export type KnowledgeRegionRay = {
  clusterId: string;
  kind: KnowledgeRegionClusterDistanceKind;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX: number;
  midY: number;
  label: string;
  distance: number;
};

export type KnowledgeRegionPathStep = {
  id: string;
  index: number;
  x: number;
  y: number;
  identity: string | null;
  createdAt: string | null;
  clusterId: string | null;
  clusterLabel: string | null;
  vector?: number[] | null;
};

export type KnowledgeRegionPathSegment = {
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX: number;
  midY: number;
  distance: number;
  label: string;
};

export type KnowledgeRegionIdentityPath = {
  key: string;
  label: string;
  steps: KnowledgeRegionPathStep[];
  segments: KnowledgeRegionPathSegment[];
};

export type KnowledgeRegionIdentityOption = {
  id: string;
  label: string;
};

export type KnowledgeRegionFigureLegendItem = {
  id: string;
  kind: "cluster" | "simulated" | "cohort" | "analysis" | "ai_use";
  label: string;
  color: string;
  toggle: "cluster" | "simulated" | "cohort" | "analysis" | "ai_use" | null;
  on: boolean;
  count?: number;
};

export type KnowledgeRegionAiUsePlot = {
  threshold: number;
  scale: number;
  thresholdRadius: number;
  models: Array<{ id: string; label: string; color: string; count: number }>;
  farCount: number;
};

export type KnowledgeRegionQuadrantSection = {
  clusterId: string;
  label: string;
  color: string;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  path: string;
};

export type KnowledgeRegionFigureView = {
  map: { size: number; cx: number; cy: number; radius: number };
  grid: KnowledgeRegionPolarGrid;
  sections: KnowledgeRegionQuadrantSection[];
  contours: KnowledgeRegionContour[];
  glyphs: KnowledgeRegionGlyph[];
  centroids: Array<{ id: string; x: number; y: number; color: string; label: string }>;
  badges: KnowledgeRegionBadge[];
  rays: KnowledgeRegionRay[];
  path: KnowledgeRegionIdentityPath | null;
  focus: { id: string; x: number; y: number; label: string } | null;
  legend: KnowledgeRegionFigureLegendItem[];
  aiUsePlot: KnowledgeRegionAiUsePlot | null;
};

function meanPoint(points: readonly { x: number; y: number }[]): { x: number; y: number } {
  const n = points.length || 1;
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / n,
    y: points.reduce((sum, point) => sum + point.y, 0) / n,
  };
}

export function knowledgeRegionClustersShowingAll(
  visibleIds: readonly string[] | null | undefined,
  allIds: readonly string[],
): boolean {
  if (!visibleIds) return true;
  return allIds.length > 0 && allIds.every((id) => visibleIds.includes(id));
}

export function clusterVisibleInKnowledgeRegion(
  clusterId: string | null | undefined,
  visibleIds: readonly string[] | null | undefined,
): boolean {
  const id = String(clusterId || "").trim();
  if (!id) return true;
  if (!visibleIds) return true;
  return visibleIds.includes(id);
}

export function knowledgeRegionVisibleIdsFromSelection(
  selected: readonly string[],
  allIds: readonly string[],
): string[] | null {
  if (knowledgeRegionClustersShowingAll(selected, allIds)) return null;
  return [...selected];
}

export function knowledgeRegionAnalysisPointLabel(kind: string | null | undefined): string {
  return kind === "verification" || kind === "verify" ? "Test" : "Students";
}

export function knowledgeRegionPointKindLabel(
  pointKind: KnowledgeRegionPointKind,
  productKind?: string | null,
): string {
  if (pointKind === "simulated") return "Simulated";
  if (pointKind === "cohort") return "Reference";
  if (pointKind === "ai_use") return "AI use";
  return knowledgeRegionAnalysisPointLabel(productKind);
}

function subjectText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function knowledgeRegionPointKind(input: {
  origin?: StudioEmbeddingOrigin | string | null;
  id?: string | null;
  identity?: string | null;
  userId?: string | null;
  linkLabel?: string | null;
  subjects?: readonly {
    user_id?: unknown;
    guest_user_id?: unknown;
    label?: unknown;
  }[] | null;
}): KnowledgeRegionPointKind {
  const linkLabel = normalizeFlowLinkLabel(input.linkLabel);
  if (
    input.origin === "simulated" &&
    (isAiUseIdentity(input.identity) || flowLinkIsAiUse(linkLabel))
  ) {
    return "ai_use";
  }
  if (isAiUseIdentity(input.identity) || flowLinkIsAiUse(linkLabel)) return "ai_use";
  if (input.origin === "simulated") return "simulated";
  if (flowLinkDefinesReference(linkLabel)) return "cohort";
  if (linkLabel && linkLabel.toLowerCase() === "test") return "analysis";
  const identity = subjectText(input.identity);
  const id = subjectText(input.id);
  const userId = subjectText(input.userId);
  for (const subject of input.subjects ?? []) {
    const label = subjectText(subject.label);
    const user = subjectText(subject.user_id);
    const guest = subjectText(subject.guest_user_id);
    const keys = [label, user, guest].filter(Boolean);
    if (identity && keys.includes(identity)) return "cohort";
    if (id && keys.includes(id)) return "cohort";
    if (userId && keys.includes(userId)) return "cohort";
  }
  return "analysis";
}

export function resolveKnowledgeRegionPointKind(
  point: Pick<KnowledgeRegionFigurePoint, "origin" | "pointKind">,
): KnowledgeRegionPointKind {
  return point.pointKind ?? (point.origin === "human" ? "analysis" : "simulated");
}

export function toggleKnowledgeRegionCluster(
  visibleIds: readonly string[] | null | undefined,
  id: string,
  allIds: readonly string[],
): string[] | null {
  const key = String(id || "").trim();
  const all = allIds.map((item) => String(item || "").trim()).filter(Boolean);
  if (!key || !all.includes(key)) {
    return visibleIds && visibleIds.length ? [...visibleIds] : null;
  }
  if (knowledgeRegionClustersShowingAll(visibleIds, all)) {
    return [key];
  }
  const current = (visibleIds ?? []).filter((item) => all.includes(item));
  if (current.includes(key)) {
    const next = current.filter((item) => item !== key);
    return next.length === 0 ? null : next;
  }
  const next = [...current, key];
  return knowledgeRegionClustersShowingAll(next, all) ? null : next;
}

export type KnowledgeRegionClusterDistanceKind = "strategy" | "ai_use";

export type KnowledgeRegionSampleClusterDistance = {
  clusterId: string;
  label: string;
  distance: number;
  group: KnowledgeRegionClusterDistanceKind;
};

export type KnowledgeRegionClusterDistance = {
  clusterId: string;
  label: string;
  distance: number;
  formatted: string;
  inCluster: boolean;
  nearest: boolean;
  kind: KnowledgeRegionClusterDistanceKind;
};

export function formatKnowledgeRegionClusterDistance(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toFixed(2);
}

export function formatKnowledgeRegionTimestamp(value: string | null | undefined): string {
  const raw = String(value || "").trim();
  if (!raw) return "—";
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return raw;
  return `${new Date(ms).toISOString().slice(0, 19).replace("T", " ")} UTC`;
}

function createdAtMs(value: string | null | undefined): number {
  const ms = Date.parse(String(value || "").trim());
  return Number.isFinite(ms) ? ms : Number.POSITIVE_INFINITY;
}

export function knowledgeRegionIdentityLabel(
  identity: string | null | undefined,
  labels?: Record<string, string> | null,
): string {
  const key = String(identity || "").trim();
  if (!key) return "";
  return String(labels?.[key] || "").trim() || key;
}

export function knowledgeRegionIdentityOptions(
  points: readonly Pick<KnowledgeRegionFigurePoint, "id" | "identity">[],
  labels?: Record<string, string> | null,
): KnowledgeRegionIdentityOption[] {
  const seen = new Map<string, string>();
  for (const point of points) {
    const key = knowledgeRegionIdentityKey(point);
    if (!key || seen.has(key)) continue;
    seen.set(key, knowledgeRegionIdentityLabel(String(point.identity || "").trim() || key, labels));
  }
  return [...seen.entries()]
    .map(([id, label]) => ({ id, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function knowledgeRegionSampleIdForIdentity(input: {
  points: readonly Pick<KnowledgeRegionFigurePoint, "id" | "identity" | "createdAt">[];
  identityKey: string | null | undefined;
  currentId?: string | null;
}): string | null {
  const key = String(input.identityKey || "").trim();
  if (!key) return null;
  const members = input.points
    .filter((point) => knowledgeRegionIdentityKey(point) === key)
    .sort((a, b) => {
      const byTime = createdAtMs(a.createdAt) - createdAtMs(b.createdAt);
      return byTime !== 0 ? byTime : String(a.id).localeCompare(String(b.id));
    });
  if (!members.length) return null;
  const current = String(input.currentId || "").trim();
  if (current && members.some((point) => point.id === current)) return current;
  return members[members.length - 1]?.id ?? null;
}

export function presentKnowledgeRegionIdentityPath(input: {
  points: readonly KnowledgeRegionFigurePoint[];
  identityKey: string | null | undefined;
  clusters?: readonly { id: string; strategyName: string }[];
}): KnowledgeRegionIdentityPath | null {
  const key = String(input.identityKey || "").trim();
  if (!key) return null;
  const clusterLabelById = new Map(
    (input.clusters ?? []).map((cluster) => [cluster.id, cluster.strategyName] as const),
  );
  const members = input.points
    .filter((point) => knowledgeRegionIdentityKey(point) === key)
    .sort((a, b) => {
      const byTime = createdAtMs(a.createdAt) - createdAtMs(b.createdAt);
      return byTime !== 0 ? byTime : String(a.id).localeCompare(String(b.id));
    });
  if (!members.length) return null;
  const steps: KnowledgeRegionPathStep[] = members.map((point, index) => ({
    id: point.id,
    index: index + 1,
    x: point.x,
    y: point.y,
    identity: point.identity,
    createdAt: point.createdAt ?? null,
    clusterId: point.clusterId,
    clusterLabel: point.clusterId ? clusterLabelById.get(point.clusterId) ?? null : null,
    vector: point.vector ?? null,
  }));
  const segments: KnowledgeRegionPathSegment[] = [];
  for (let i = 1; i < steps.length; i += 1) {
    const from = steps[i - 1]!;
    const to = steps[i]!;
    const distance = pointDistance(from, to);
    segments.push({
      fromId: from.id,
      toId: to.id,
      x1: from.x,
      y1: from.y,
      x2: to.x,
      y2: to.y,
      midX: (from.x + to.x) / 2,
      midY: (from.y + to.y) / 2,
      distance,
      label: formatStudioHighDimDistance(distance),
    });
  }
  return {
    key,
    label: String(members[0]?.identity || "").trim() || key,
    steps,
    segments,
  };
}

export function presentKnowledgeRegionClusterDistances(input: {
  vector?: number[] | null | undefined;
  clusters: readonly { id: string; strategyName: string }[];
  regions?: readonly Pick<RegionCentroidInput, "id" | "centroid" | "cosine_threshold">[];
  precomputed?: readonly KnowledgeRegionSampleClusterDistance[] | null;
  kind?: KnowledgeRegionClusterDistanceKind;
}): KnowledgeRegionClusterDistance[] {
  const kind = input.kind === "ai_use" ? "ai_use" : "strategy";
  const labelById = new Map(input.clusters.map((cluster) => [cluster.id, cluster.strategyName] as const));
  const allowed = new Set(labelById.keys());
  const precomputed = (input.precomputed ?? []).filter(
    (row) => row.group === kind && (!allowed.size || allowed.has(row.clusterId)),
  );
  if (precomputed.length) {
    const rows = precomputed
      .map((row) => {
        const distance = Number(row.distance);
        if (!Number.isFinite(distance)) return null;
        return {
          clusterId: row.clusterId,
          label: labelById.get(row.clusterId) || row.label,
          distance,
          formatted: formatKnowledgeRegionClusterDistance(distance),
          inCluster: false,
          nearest: false,
          kind,
        };
      })
      .filter((row): row is KnowledgeRegionClusterDistance => !!row)
      .sort((a, b) => a.distance - b.distance || a.label.localeCompare(b.label));
    if (rows[0]) rows[0].nearest = true;
    return rows;
  }
  const vector = Array.isArray(input.vector) ? input.vector : [];
  const regionById = new Map((input.regions ?? []).map((region) => [region.id, region] as const));
  const rows = input.clusters
    .map((cluster) => {
      const region = regionById.get(cluster.id);
      const centroid = region?.centroid;
      if (
        !region ||
        !Array.isArray(centroid) ||
        !centroid.length ||
        vector.length !== centroid.length
      ) {
        return null;
      }
      const distance = l2Distance(vector, centroid);
      if (!Number.isFinite(distance)) return null;
      return {
        clusterId: cluster.id,
        label: cluster.strategyName,
        distance,
        formatted: formatKnowledgeRegionClusterDistance(distance),
        inCluster: studioPointInsideHighDimRegion(vector, region),
        nearest: false,
        kind,
      };
    })
    .filter((row): row is KnowledgeRegionClusterDistance => !!row)
    .sort((a, b) => a.distance - b.distance);
  if (rows[0]) rows[0].nearest = true;
  return rows;
}

export function presentKnowledgeRegionPointDistances(input: {
  vector?: number[] | null | undefined;
  strategyClusters: readonly { id: string; strategyName: string }[];
  aiUseClusters?: readonly { id: string; strategyName: string }[];
  regions?: readonly Pick<RegionCentroidInput, "id" | "centroid" | "cosine_threshold">[];
  precomputed?: readonly KnowledgeRegionSampleClusterDistance[] | null;
}): {
  strategy: KnowledgeRegionClusterDistance[];
  aiUse: KnowledgeRegionClusterDistance[];
  all: KnowledgeRegionClusterDistance[];
} {
  const strategy = presentKnowledgeRegionClusterDistances({
    vector: input.vector,
    clusters: input.strategyClusters,
    regions: input.regions,
    precomputed: input.precomputed,
    kind: "strategy",
  });
  const aiUse = presentKnowledgeRegionClusterDistances({
    vector: input.vector,
    clusters: input.aiUseClusters ?? [],
    regions: input.regions,
    precomputed: input.precomputed,
    kind: "ai_use",
  });
  return { strategy, aiUse, all: [...strategy, ...aiUse] };
}

export function knowledgeRegionClusterColor(index: number): string {
  const palette = KNOWLEDGE_REGION_CLUSTER_COLORS;
  return palette[((index % palette.length) + palette.length) % palette.length]!;
}

export function knowledgeRegionGlyphForPoint(
  point: Pick<KnowledgeRegionFigurePoint, "id" | "origin" | "clusterId" | "pointKind">,
  _stray = false,
): KnowledgeRegionGlyphKind {
  const kind = resolveKnowledgeRegionPointKind(point);
  if (kind === "analysis") return "diamond";
  if (kind === "cohort") return "filled-circle";
  return "open-circle";
}

function badgeWidth(label: string): number {
  return Math.min(168, Math.max(40, label.length * 6.35 + 16));
}

const BADGE_HEIGHT = 18;

function clampBadgeBox(
  x: number,
  y: number,
  width: number,
  size: number,
  pad = 6,
): { x: number; y: number } {
  return {
    x: Math.min(size - width - pad, Math.max(pad, x)),
    y: Math.min(size - BADGE_HEIGHT - pad, Math.max(pad, y)),
  };
}

function mapPointsToDisk(
  points: readonly { id: string; x: number; y: number }[],
  disk: { cx: number; cy: number; radius: number },
): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  if (!points.length) return out;
  const origin = meanPoint(points);
  let max = 0;
  for (const point of points) {
    max = Math.max(max, Math.hypot(point.x - origin.x, point.y - origin.y));
  }
  const inner = disk.radius * 0.78;
  const scale = max > 1e-6 ? inner / max : 1;
  for (const point of points) {
    out.set(point.id, {
      x: disk.cx + (point.x - origin.x) * scale,
      y: disk.cy + (point.y - origin.y) * scale,
    });
  }
  return out;
}

function pointDistance(
  from: { x: number; y: number; vector?: number[] | null },
  to: { x: number; y: number; vector?: number[] | null },
): number {
  const a = from.vector;
  const b = to.vector;
  if (Array.isArray(a) && Array.isArray(b) && a.length && a.length === b.length) {
    return l2Distance(a, b);
  }
  return Math.hypot(from.x - to.x, from.y - to.y);
}

export {
  knowledgeRegionUnsysDistance,
  placeKnowledgeRegionQuadrantPoints,
  nearestAiUseClusterDistance,
  placeKnowledgeRegionAiUsePoints,
  defaultAiUseThreshold,
  assignNearestAiUseModel,
  normalizeAiUseRadius,
  aiUseRadiusScale,
  DEFAULT_AI_USE_THRESHOLD,
  knowledgeRegionAiUseColor,
};

export function presentKnowledgeRegionFigure(input: {
  points: readonly KnowledgeRegionFigurePoint[];
  clusters: readonly { id: string; strategyName: string; vector?: number[] | null }[];
  parent: { id: string; name: string; center?: { x: number; y: number } | null };
  showReal?: boolean;
  showSimulated?: boolean;
  visiblePointKinds?: readonly KnowledgeRegionPointKind[] | null;
  analysisLabel?: string | null;
  selectedClusterId?: string | null;
  visibleClusterIds?: readonly string[] | null;
  selectedPointId?: string | null;
  mode?: KnowledgeRegionFigureMode | string | null;
  projection?: KnowledgeRegionFigureProjection | string | null;
  aiUseClusters?: readonly { id: string; strategyName: string; vector?: number[] | null }[];
  aiUseThreshold?: number | null;
  showDistanceLines?: boolean;
  clusterDistances?: readonly KnowledgeRegionClusterDistance[] | null;
}): KnowledgeRegionFigureView {
  const visiblePointKinds = new Set<KnowledgeRegionPointKind>(
    input.visiblePointKinds
      ? input.visiblePointKinds
      : [
          ...(input.showSimulated !== false ? (["simulated"] as const) : []),
          ...(input.showReal ? (["cohort", "analysis"] as const) : []),
        ],
  );
  const showSimulated = visiblePointKinds.has("simulated");
  const analysisLabel = input.analysisLabel || "Test";
  const visibleClusterIds =
    input.visibleClusterIds !== undefined
      ? input.visibleClusterIds
      : input.selectedClusterId
        ? [input.selectedClusterId]
        : null;
  const selectedPointId = input.selectedPointId || null;
  const mode = parseKnowledgeRegionFigureMode(input.mode);
  const space = knowledgeRegionFigureSpace(mode);
  const track = knowledgeRegionFigureTrack(mode);
  const projection = parseKnowledgeRegionFigureProjection(input.projection);
  const map = {
    size: KNOWLEDGE_REGION_MAP_SIZE,
    cx: KNOWLEDGE_REGION_MAP_CENTER.x,
    cy: KNOWLEDGE_REGION_MAP_CENTER.y,
    radius: KNOWLEDGE_REGION_MAP_RADIUS,
  };
  const visible = input.points.filter((point) => {
    const kind = resolveKnowledgeRegionPointKind(point);
    if (!visiblePointKinds.has(kind)) return false;
    if (point.clusterId && !clusterVisibleInKnowledgeRegion(point.clusterId, visibleClusterIds)) {
      return kind !== "simulated";
    }
    return true;
  });
  const wedgeClusters = input.clusters
    .map((cluster, index) => ({
      ...cluster,
      color: knowledgeRegionClusterColor(index),
      colorIndex: index,
    }))
    .filter((cluster) => clusterVisibleInKnowledgeRegion(cluster.id, visibleClusterIds));
  const aiUseClusters = (input.aiUseClusters ?? []).map((cluster, index) => ({
    ...cluster,
    color: knowledgeRegionAiUseColor(index),
  }));
  const aiUseThreshold =
    typeof input.aiUseThreshold === "number" && Number.isFinite(input.aiUseThreshold)
      ? input.aiUseThreshold
      : DEFAULT_AI_USE_THRESHOLD;
  const quadrantPlacement =
    space === "quadrant"
      ? placeKnowledgeRegionQuadrantPoints({
          points: visible,
          clusters: wedgeClusters,
          map,
        })
      : null;
  const aiUsePlacement =
    space === "ai_use"
      ? placeKnowledgeRegionAiUsePoints({
          points: visible,
          clusters: aiUseClusters,
          threshold: aiUseThreshold,
          map,
        })
      : null;
  const quadrant = quadrantPlacement ?? aiUsePlacement;
  const grid = quadrant
    ? {
        ...knowledgeRegionPolarGrid({
          cx: map.cx,
          cy: map.cy,
          radius: map.radius,
          spokes: Math.max(4, space === "ai_use" ? aiUseClusters.length : wedgeClusters.length),
        }),
        spokes: quadrant.spokes,
      }
    : knowledgeRegionPolarGrid(map);
  const projected =
    space === "full"
      ? visible.map((point) => {
          const xy = knowledgeRegionFigureProjectionCoords(
            { x: point.x, y: point.y, z: point.z ?? 0 },
            projection,
          );
          return { ...point, x: xy.x, y: xy.y };
        })
      : visible;
  const placed = quadrant
    ? new Map([...quadrant.placed].map(([id, row]) => [id, { x: row.x, y: row.y }] as const))
    : mapPointsToDisk(projected, map);
  const located = projected
    .map((point): KnowledgeRegionFigurePoint | null => {
      const xy = placed.get(point.id);
      if (!xy) return null;
      const assigned = quadrant?.placed.get(point.id)?.clusterId;
      return {
        ...point,
        x: xy.x,
        y: xy.y,
        strategyClusterId: point.strategyClusterId ?? point.clusterId ?? null,
        clusterId: assigned ?? point.clusterId,
      };
    })
    .filter((point): point is KnowledgeRegionFigurePoint => !!point);

  const clusterMeta = input.clusters.map((cluster, index) => {
    const members = located.filter(
      (point) => (point.strategyClusterId ?? point.clusterId) === cluster.id,
    );
    const center = members.length ? meanPoint(members) : null;
    const memberVectors = members
      .map((point) => point.vector)
      .filter((vector): vector is number[] => Array.isArray(vector) && vector.length > 0);
    const vector =
      cluster.vector && cluster.vector.length
        ? cluster.vector
        : memberVectors.length
          ? memberVectors[0]!.map(
              (_, dim) =>
                memberVectors.reduce((sum, row) => sum + (row[dim] ?? 0), 0) / memberVectors.length,
            )
          : null;
    return {
      ...cluster,
      color: knowledgeRegionClusterColor(index),
      members,
      center,
      vector,
    };
  });

  const radii = clusterMeta
    .filter((cluster) => cluster.center && cluster.members.length)
    .map((cluster) => {
      const center = cluster.center!;
      const distances = cluster.members.map((point) => Math.hypot(point.x - center.x, point.y - center.y));
      distances.sort((a, b) => a - b);
      return distances[Math.floor(distances.length * 0.7)] || 24;
    });
  const strayRadius = radii.length ? Math.max(...radii) * 1.85 : map.radius * 0.55;

  const glyphs: KnowledgeRegionGlyph[] = located.map((point) => {
    const home = clusterMeta.find((cluster) => cluster.id === point.clusterId);
    const stray =
      !home?.center ||
      Math.hypot(point.x - home.center.x, point.y - home.center.y) > strayRadius;
    const aiPlaced = aiUsePlacement?.placed.get(point.id);
    const nearestLabel = aiPlaced?.nearestAiUseLabel ?? point.nearestAiUseLabel ?? null;
    const nearestDistance = aiPlaced?.nearestAiUseDistance ?? point.nearestAiUseDistance ?? null;
    const closeToAiUse = aiPlaced?.closeToAiUse;
    return {
      id: point.id,
      x: point.x,
      y: point.y,
      origin: point.origin,
      pointKind: resolveKnowledgeRegionPointKind(point),
      clusterId: point.clusterId,
      identity: point.identity,
      glyph: knowledgeRegionGlyphForPoint(point, stray),
      stray,
      nearestAiUseLabel: nearestLabel,
      nearestAiUseDistance: nearestDistance,
      closeToAiUse,
    };
  });

  const contours: KnowledgeRegionContour[] = [];
  const centroids: KnowledgeRegionFigureView["centroids"] = [];
  const badges: KnowledgeRegionBadge[] = [];
  const sections = quadrant?.sections ?? [];
  if (quadrant) {
    for (const section of sections) {
      const label = section.label;
      const width = badgeWidth(label);
      const rim =
        space === "ai_use" ? Math.max(24, map.radius - 36) : map.radius - 14;
      const rimX = map.cx + Math.cos(section.midAngle) * rim;
      const rimY = map.cy + Math.sin(section.midAngle) * rim;
      const box = clampBadgeBox(
        rimX - width / 2,
        rimY - BADGE_HEIGHT / 2,
        width,
        map.size,
      );
      badges.push({
        id: section.clusterId,
        kind: "cluster",
        label,
        x: box.x,
        y: box.y,
        width,
        color: section.color,
      });
    }
  } else {
    for (const cluster of clusterMeta) {
      if (!cluster.members.length || !cluster.center) continue;
      densityContourPaths(cluster.members, 3).forEach((path, level) => {
        contours.push({
          clusterId: cluster.id,
          level,
          path,
          color: cluster.color,
        });
      });
      centroids.push({
        id: cluster.id,
        x: cluster.center.x,
        y: cluster.center.y,
        color: cluster.color,
        label: cluster.strategyName,
      });
      const outwardX = cluster.center.x - map.cx;
      const outwardY = cluster.center.y - map.cy;
      const outward = Math.hypot(outwardX, outwardY) || 1;
      const label = cluster.strategyName;
      const width = badgeWidth(label);
      const box = clampBadgeBox(
        cluster.center.x + (outwardX / outward) * 26 - width / 2,
        cluster.center.y + (outwardY / outward) * 26 - 28,
        width,
        map.size,
      );
      badges.push({
        id: cluster.id,
        kind: "cluster",
        label,
        x: box.x,
        y: box.y,
        width,
        color: cluster.color,
      });
    }
  }

  const focusGlyph = selectedPointId
    ? glyphs.find((glyph) => glyph.id === selectedPointId) ?? null
    : null;
  const focusPoint = focusGlyph
    ? located.find((point) => point.id === focusGlyph.id) ?? null
    : null;
  const focus = focusGlyph
    ? {
        id: focusGlyph.id,
        x: focusGlyph.x,
        y: focusGlyph.y,
        label: focusGlyph.identity || focusGlyph.id,
      }
    : null;
  if (focus) {
    const width = badgeWidth(focus.label);
    const box = clampBadgeBox(focus.x - width / 2, focus.y - 34, width, map.size);
    badges.push({
      id: `focus-${focus.id}`,
      kind: "focus",
      label: focus.label,
      x: box.x,
      y: box.y,
      width,
      color: "#ffffff",
    });
  }

  const path =
    track === "path" && focusPoint
      ? presentKnowledgeRegionIdentityPath({
          points: located,
          identityKey: knowledgeRegionIdentityKey(focusPoint),
          clusters: space === "ai_use" ? aiUseClusters : input.clusters,
        })
      : null;

  const aiUseMeta = aiUseClusters.map((cluster) => {
    const members = located.filter(
      (point) =>
        point.pointKind === "ai_use"
          ? point.strategyClusterId === cluster.id || point.clusterId === cluster.id
          : point.nearestAiUseClusterId === cluster.id,
    );
    const center = members.length ? meanPoint(members) : null;
    const section = space === "ai_use" ? sections.find((row) => row.clusterId === cluster.id) : null;
    const visual = section
      ? {
          x: map.cx + Math.cos(section.midAngle) * map.radius * 0.42,
          y: map.cy + Math.sin(section.midAngle) * map.radius * 0.42,
        }
      : center;
    return { ...cluster, center: visual };
  });
  const strategyVisual = clusterMeta.map((cluster) => {
    const section = space === "quadrant" ? sections.find((row) => row.clusterId === cluster.id) : null;
    const visual = section
      ? {
          x: map.cx + Math.cos(section.midAngle) * map.radius * 0.42,
          y: map.cy + Math.sin(section.midAngle) * map.radius * 0.42,
        }
      : cluster.center;
    return { ...cluster, center: visual };
  });

  const rays: KnowledgeRegionRay[] = [];
  const showDistanceLines = knowledgeRegionFigureShowDistanceLines({
    space,
    enabled: input.showDistanceLines,
  });
  if (showDistanceLines && focus && focusPoint) {
    const distanceById = new Map(
      (input.clusterDistances ?? []).map((row) => [row.clusterId, row] as const),
    );
    const targets: Array<{
      clusterId: string;
      kind: KnowledgeRegionClusterDistanceKind;
      x: number;
      y: number;
      vector?: number[] | null;
    }> = [];
    for (const cluster of strategyVisual) {
      if (!cluster.center) continue;
      targets.push({
        clusterId: cluster.id,
        kind: "strategy",
        x: cluster.center.x,
        y: cluster.center.y,
        vector: cluster.vector,
      });
    }
    for (const cluster of aiUseMeta) {
      if (!cluster.center) continue;
      targets.push({
        clusterId: cluster.id,
        kind: "ai_use",
        x: cluster.center.x,
        y: cluster.center.y,
        vector: cluster.vector,
      });
    }
    const ranked = targets
      .map((target) => {
        const listed = distanceById.get(target.clusterId);
        const distance =
          listed?.distance ??
          pointDistance(focusPoint, { x: target.x, y: target.y, vector: target.vector });
        return { ...target, distance, formatted: listed?.formatted };
      })
      .sort((a, b) => a.distance - b.distance);
    for (const row of ranked) {
      rays.push({
        clusterId: row.clusterId,
        kind: row.kind,
        x1: focus.x,
        y1: focus.y,
        x2: row.x,
        y2: row.y,
        midX: (focus.x + row.x) / 2,
        midY: (focus.y + row.y) / 2,
        distance: row.distance,
        label: row.formatted ?? formatKnowledgeRegionClusterDistance(row.distance),
      });
    }
  }

  const learnerGlyphs = glyphs.filter((glyph) => glyph.pointKind !== "ai_use");
  const aiUsePlot: KnowledgeRegionAiUsePlot | null = aiUsePlacement
    ? {
          threshold: aiUsePlacement.threshold,
          scale: aiUsePlacement.scale,
          thresholdRadius: aiUsePlacement.thresholdRadius,
          models: aiUseClusters.map((cluster) => ({
            id: cluster.id,
            label: cluster.strategyName,
            color: cluster.color,
            count: learnerGlyphs.filter(
              (glyph) => glyph.clusterId === cluster.id && glyph.closeToAiUse,
            ).length,
          })),
          farCount: learnerGlyphs.filter((glyph) => !glyph.closeToAiUse).length,
        }
      : null;

  const legend: KnowledgeRegionFigureLegendItem[] = [
    ...(space === "ai_use"
      ? (aiUsePlot?.models ?? []).map((model) => ({
          id: model.id,
          kind: "ai_use" as const,
          label: model.label,
          color: model.color,
          toggle: null,
          on: true,
          count: model.count,
        }))
      : input.clusters.map((cluster, index) => ({
          id: cluster.id,
          kind: "cluster" as const,
          label: cluster.strategyName,
          color: knowledgeRegionClusterColor(index),
          toggle: "cluster" as const,
          on: clusterVisibleInKnowledgeRegion(cluster.id, visibleClusterIds),
        }))),
    {
      id: "simulated",
      kind: "simulated",
      label: "Simulated",
      color: STUDIO_SIMULATED_FILL,
      toggle: "simulated",
      on: showSimulated,
    },
    {
      id: "cohort",
      kind: "cohort",
      label: "Reference",
      color: STUDIO_HUMAN_FILL,
      toggle: "cohort",
      on: visiblePointKinds.has("cohort"),
    },
    {
      id: "analysis",
      kind: "analysis",
      label: analysisLabel,
      color: KNOWLEDGE_REGION_ANALYSIS_FILL,
      toggle: "analysis",
      on: visiblePointKinds.has("analysis"),
    },
    {
      id: "ai_use",
      kind: "ai_use",
      label: "AI use",
      color: "#c48b6a",
      toggle: "ai_use",
      on: visiblePointKinds.has("ai_use"),
    },
  ];

  return {
    map,
    grid,
    sections,
    contours,
    glyphs,
    centroids,
    badges,
    rays,
    path,
    focus,
    legend,
    aiUsePlot,
  };
}
