/**
 * Alternative 2D views of the knowledge-region map from the same PCA frame.
 * Default (1–2) is the existing PC1–PC2 layout. Other options are cheap
 * slices or a polar remapping of those three components.
 */

import { projectVectors3D } from "@/lib/knowledge-config/project-2d";

export type KnowledgeRegionFigureProjection = "pca12" | "pca13" | "pca23" | "polar";

export const KNOWLEDGE_REGION_FIGURE_PROJECTION_IDS = [
  "pca12",
  "pca13",
  "pca23",
  "polar",
] as const satisfies readonly KnowledgeRegionFigureProjection[];

export const KNOWLEDGE_REGION_FIGURE_PROJECTION_OPTIONS: ReadonlyArray<{
  id: KnowledgeRegionFigureProjection;
  label: string;
}> = [
  { id: "pca12", label: "1–2" },
  { id: "pca13", label: "1–3" },
  { id: "pca23", label: "2–3" },
  { id: "polar", label: "Polar" },
];

export const KNOWLEDGE_REGION_FIGURE_PROJECTION_EASE = 280;

export function isKnowledgeRegionFigureProjection(
  value: unknown,
): value is KnowledgeRegionFigureProjection {
  return (
    typeof value === "string" &&
    (KNOWLEDGE_REGION_FIGURE_PROJECTION_IDS as readonly string[]).includes(value)
  );
}

export function parseKnowledgeRegionFigureProjection(
  value: unknown,
): KnowledgeRegionFigureProjection {
  return isKnowledgeRegionFigureProjection(value) ? value : "pca12";
}

export type KnowledgeRegionPcaFrame = {
  x: number;
  y: number;
  z: number;
};

function finite(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  }
  return sorted[mid] ?? 0;
}

/**
 * Map a third PCA component into the same pixel frame as screenX/screenY.
 * SVG y grows down, so the fitted y scale is negative.
 */
export function knowledgeRegionFigureScreenAffine(input: {
  data: readonly { x: number; y: number }[];
  screen: readonly { x: number; y: number }[];
}): { scale: number; originX: number; originY: number } {
  const n = Math.min(input.data.length, input.screen.length);
  const xRatios: number[] = [];
  const yRatios: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const di = input.data[i]!;
    const si = input.screen[i]!;
    for (let j = i + 1; j < n; j += 1) {
      const dj = input.data[j]!;
      const sj = input.screen[j]!;
      const dx = dj.x - di.x;
      const dy = dj.y - di.y;
      if (Math.abs(dx) > 1e-9) xRatios.push((sj.x - si.x) / dx);
      if (Math.abs(dy) > 1e-9) yRatios.push((sj.y - si.y) / dy);
    }
  }
  const sx = xRatios.length ? median(xRatios) : 0;
  const sy = yRatios.length ? median(yRatios) : 0;
  const scale = Math.abs(sx) >= Math.abs(sy) ? Math.abs(sx) : Math.abs(sy);
  let originX = 0;
  let originY = 0;
  if (n > 0 && scale > 1e-12) {
    originX =
      input.screen.reduce((sum, p, i) => sum + p.x - scale * finite(input.data[i]?.x), 0) / n;
    originY =
      input.screen.reduce((sum, p, i) => sum + p.y + scale * finite(input.data[i]?.y), 0) / n;
  } else if (n > 0) {
    originX = input.screen.reduce((sum, p) => sum + p.x, 0) / n;
    originY = input.screen.reduce((sum, p) => sum + p.y, 0) / n;
  }
  return { scale: scale > 1e-12 ? scale : 1, originX, originY };
}

export function knowledgeRegionFigureScreenZ(input: {
  data: readonly { x: number; y: number }[];
  screen: readonly { x: number; y: number }[];
  z: readonly number[];
}): number[] {
  const affine = knowledgeRegionFigureScreenAffine(input);
  return input.z.map((value) => affine.originY - affine.scale * finite(value));
}

/** Joint PCA-3 of point (+ optional region) vectors; first `count` rows are the points. */
export function knowledgeRegionFigurePca3(
  vectors: readonly number[][],
  count = vectors.length,
): KnowledgeRegionPcaFrame[] {
  const n = Math.max(0, Math.min(count, vectors.length));
  if (!n) return [];
  return projectVectors3D([...vectors], "pca")
    .slice(0, n)
    .map((point) => ({
      x: finite(point.x),
      y: finite(point.y),
      z: finite(point.z),
    }));
}

export function knowledgeRegionFigureScreenZFromJoint(input: {
  coords: readonly { x: number; y: number; screenX: number; screenY: number }[];
  jointVectors: readonly number[][];
}): number[] {
  const n = input.coords.length;
  if (!n) return [];
  const pca3 = knowledgeRegionFigurePca3(input.jointVectors, n);
  return knowledgeRegionFigureScreenZ({
    data: input.coords.map((point) => ({ x: point.x, y: point.y })),
    screen: input.coords.map((point) => ({ x: point.screenX, y: point.screenY })),
    z: input.coords.map((_, index) => pca3[index]?.z ?? 0),
  });
}

export function knowledgeRegionFigureProjectionCoords(
  point: KnowledgeRegionPcaFrame,
  projection: KnowledgeRegionFigureProjection | string | null | undefined,
): { x: number; y: number } {
  const x = finite(point.x);
  const y = finite(point.y);
  const z = finite(point.z);
  switch (parseKnowledgeRegionFigureProjection(projection)) {
    case "pca13":
      return { x, y: z };
    case "pca23":
      return { x: y, y: z };
    case "polar": {
      const angle = Math.atan2(y, x);
      const radius = Math.hypot(x, y, z);
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      };
    }
    default:
      return { x, y };
  }
}

export function knowledgeRegionFigureEase(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - (1 - clamped) ** 3;
}

export function lerpKnowledgeRegionFigureCoords(
  from: readonly { id: string; x: number; y: number }[],
  to: readonly { id: string; x: number; y: number }[],
  t: number,
): Array<{ id: string; x: number; y: number }> {
  const u = Math.min(1, Math.max(0, t));
  const prev = new Map(from.map((point) => [point.id, point] as const));
  return to.map((point) => {
    const start = prev.get(point.id);
    if (!start) return { id: point.id, x: point.x, y: point.y };
    return {
      id: point.id,
      x: start.x + (point.x - start.x) * u,
      y: start.y + (point.y - start.y) * u,
    };
  });
}
