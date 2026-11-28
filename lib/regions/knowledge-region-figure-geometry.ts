import {
  KNOWLEDGE_REGION_MAP_CENTER,
  KNOWLEDGE_REGION_MAP_RADIUS,
} from "@/lib/regions/knowledge-region-figure-viewport";

export type KnowledgeRegionPolarGrid = {
  cx: number;
  cy: number;
  radius: number;
  rings: number[];
  spokes: Array<{ x1: number; y1: number; x2: number; y2: number }>;
};

export function meanFigurePoint(
  points: readonly { x: number; y: number }[],
): { x: number; y: number } {
  if (!points.length) return { x: 0, y: 0 };
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  return { x: x / points.length, y: y / points.length };
}

export function knowledgeRegionPolarGrid(input?: {
  cx?: number;
  cy?: number;
  radius?: number;
  rings?: number;
  spokes?: number;
}): KnowledgeRegionPolarGrid {
  const cx = input?.cx ?? KNOWLEDGE_REGION_MAP_CENTER.x;
  const cy = input?.cy ?? KNOWLEDGE_REGION_MAP_CENTER.y;
  const radius = input?.radius ?? KNOWLEDGE_REGION_MAP_RADIUS;
  const ringCount = Math.max(2, Math.round(input?.rings ?? 5));
  const spokeCount = Math.max(4, Math.round(input?.spokes ?? 12));
  const rings: number[] = [];
  for (let i = 1; i <= ringCount; i += 1) rings.push((radius * i) / ringCount);
  const spokes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (let i = 0; i < spokeCount; i += 1) {
    const angle = (Math.PI * 2 * i) / spokeCount;
    spokes.push({
      x1: cx,
      y1: cy,
      x2: cx + Math.cos(angle) * radius,
      y2: cy + Math.sin(angle) * radius,
    });
  }
  return { cx, cy, radius, rings, spokes };
}

export function convexHull(
  points: readonly { x: number; y: number }[],
): { x: number; y: number }[] {
  const unique = [...points]
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
    .sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  if (unique.length <= 1) return unique.map((point) => ({ ...point }));
  const cross = (
    o: { x: number; y: number },
    a: { x: number; y: number },
    b: { x: number; y: number },
  ) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: { x: number; y: number }[] = [];
  for (const point of unique) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper: { x: number; y: number }[] = [];
  for (let i = unique.length - 1; i >= 0; i -= 1) {
    const point = unique[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function inflatePolygon(
  points: readonly { x: number; y: number }[],
  pad: number,
  miterLimit = 2.2,
): { x: number; y: number }[] {
  if (points.length === 0) return [];
  if (points.length === 1) return [{ x: points[0]!.x, y: points[0]!.y }];
  const n = points.length;
  const origin = meanFigurePoint(points);
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i += 1) {
    const prev = points[(i + n - 1) % n]!;
    const curr = points[i]!;
    const next = points[(i + 1) % n]!;
    const e1x = curr.x - prev.x;
    const e1y = curr.y - prev.y;
    const e2x = next.x - curr.x;
    const e2y = next.y - curr.y;
    const l1 = Math.hypot(e1x, e1y) || 1;
    const l2 = Math.hypot(e2x, e2y) || 1;
    let nx = -e1y / l1 + -e2y / l2;
    let ny = e1x / l1 + e2x / l2;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const awayX = curr.x - origin.x;
    const awayY = curr.y - origin.y;
    if (nx * awayX + ny * awayY < 0) {
      nx = -nx;
      ny = -ny;
    }
    const n1x = -e1y / l1;
    const n1y = e1x / l1;
    const cos = Math.max(0.38, Math.abs(n1x * nx + n1y * ny));
    const miter = Math.min(pad * miterLimit, pad / cos);
    out.push({ x: curr.x + nx * miter, y: curr.y + ny * miter });
  }
  return out;
}

function ellipsePath(cx: number, cy: number, rx: number, ry: number, rotation: number): string {
  const major = Math.max(rx, ry + 4);
  const minor = Math.min(rx, ry);
  const cr = Math.cos(rotation);
  const sr = Math.sin(rotation);
  const dx = cr * major;
  const dy = sr * major;
  const deg = (rotation * 180) / Math.PI;
  return `M ${(cx - dx).toFixed(2)} ${(cy - dy).toFixed(2)} A ${major.toFixed(2)} ${minor.toFixed(2)} ${deg.toFixed(2)} 0 1 ${(cx + dx).toFixed(2)} ${(cy + dy).toFixed(2)} A ${major.toFixed(2)} ${minor.toFixed(2)} ${deg.toFixed(2)} 0 1 ${(cx - dx).toFixed(2)} ${(cy - dy).toFixed(2)} Z`;
}

function smoothClosedPath(points: readonly { x: number; y: number }[]): string {
  if (!points.length) return "";
  if (points.length === 1) return ellipsePath(points[0]!.x, points[0]!.y, 22, 15, 0.32);
  if (points.length === 2) {
    const a = points[0]!;
    const b = points[1]!;
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    return ellipsePath(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      span / 2 + Math.min(14, span * 0.4 + 8),
      Math.min(12, span * 0.28 + 7),
      Math.atan2(b.y - a.y, b.x - a.x),
    );
  }
  const n = points.length;
  const at = (i: number) => points[(i + n) % n]!;
  let d = `M ${at(0).x.toFixed(2)} ${at(0).y.toFixed(2)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

function clusterSpan(points: readonly { x: number; y: number }[]): number {
  const origin = meanFigurePoint(points);
  return points.reduce(
    (max, point) => Math.max(max, Math.hypot(point.x - origin.x, point.y - origin.y)),
    0,
  );
}

export function blobPathFromPoints(
  points: readonly { x: number; y: number }[],
  pad = 16,
): string {
  const usable = points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (!usable.length) return "";
  if (usable.length <= 2) return smoothClosedPath(usable);
  const span = clusterSpan(usable);
  const limited = Math.min(pad, Math.max(6, span * 0.32 + 6));
  return smoothClosedPath(inflatePolygon(convexHull(usable), limited));
}

function scaleRingToward(
  points: readonly { x: number; y: number }[],
  origin: { x: number; y: number },
  scale: number,
): { x: number; y: number }[] {
  return points.map((point) => ({
    x: origin.x + (point.x - origin.x) * scale,
    y: origin.y + (point.y - origin.y) * scale,
  }));
}

export function densityContourRings(
  points: readonly { x: number; y: number }[],
  layers = 3,
): { x: number; y: number }[][] {
  const usable = points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (!usable.length) return [];
  const count = Math.max(2, Math.min(3, Math.round(layers)));
  const origin = meanFigurePoint(usable);
  const span = clusterSpan(usable);
  let outer: { x: number; y: number }[];
  if (usable.length === 1) {
    const p = usable[0]!;
    outer = [
      { x: p.x + 20, y: p.y },
      { x: p.x, y: p.y + 14 },
      { x: p.x - 20, y: p.y },
      { x: p.x, y: p.y - 14 },
    ];
  } else if (usable.length === 2) {
    const a = usable[0]!;
    const b = usable[1]!;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const major = len / 2 + Math.min(12, span * 0.4 + 7);
    const minor = Math.min(11, span * 0.3 + 6);
    outer = [
      { x: mx + ux * major, y: my + uy * major },
      { x: mx + px * minor, y: my + py * minor },
      { x: mx - ux * major, y: my - uy * major },
      { x: mx - px * minor, y: my - py * minor },
    ];
  } else {
    const pad = Math.min(14, Math.max(7, span * 0.28 + 6));
    outer = inflatePolygon(convexHull(usable), pad);
  }
  return Array.from({ length: count }, (_, i) =>
    scaleRingToward(outer, origin, 1 - (i / (count - 1)) * 0.58),
  );
}

export function densityContourPaths(
  points: readonly { x: number; y: number }[],
  layers = 3,
): string[] {
  return densityContourRings(points, layers).map((ring) => smoothClosedPath(ring));
}

export function diamondGlyphPoints(cx: number, cy: number, r: number): string {
  return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
}
