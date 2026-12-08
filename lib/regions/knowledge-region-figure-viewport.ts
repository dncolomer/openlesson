export const KNOWLEDGE_REGION_MAP_SIZE = 480;
export const KNOWLEDGE_REGION_MAP_CENTER = { x: 240, y: 240 };
export const KNOWLEDGE_REGION_MAP_RADIUS = 208;

export const KNOWLEDGE_REGION_FIGURE_ZOOM_FIT = 1;
export const KNOWLEDGE_REGION_FIGURE_ZOOM_MIN = 1;
export const KNOWLEDGE_REGION_FIGURE_ZOOM_MAX = 16;
export const KNOWLEDGE_REGION_FIGURE_ZOOM_STEP = 1.25;
export const KNOWLEDGE_REGION_FIGURE_FOCUS_PAD = 1.4;
export const KNOWLEDGE_REGION_FIGURE_FOCUS_MIN_SPAN = 12;
export const KNOWLEDGE_REGION_FIGURE_LABEL_PAD = 8;
export const KNOWLEDGE_REGION_FIGURE_LABEL_GLYPH_RADIUS = 4.2;
export const KNOWLEDGE_REGION_FIGURE_LABEL_MIN_SEGMENT = 40;
export const KNOWLEDGE_REGION_FIGURE_HIT_PX = 12;
export const KNOWLEDGE_REGION_FIGURE_CLICK_PX = 6;
export const KNOWLEDGE_REGION_FIGURE_WHEEL_SCALE = 0.0016;
export const KNOWLEDGE_REGION_FIGURE_CAMERA_EASE = 160;

export type KnowledgeRegionFigureCamera = {
  zoom: number;
  panX: number;
  panY: number;
};

export type KnowledgeRegionFigureFrameBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export function clampKnowledgeRegionFigureZoom(value: unknown): number {
  const zoom = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(zoom) || zoom <= 0) return KNOWLEDGE_REGION_FIGURE_ZOOM_FIT;
  return Math.min(
    KNOWLEDGE_REGION_FIGURE_ZOOM_MAX,
    Math.max(KNOWLEDGE_REGION_FIGURE_ZOOM_MIN, zoom),
  );
}

export function knowledgeRegionFigureZoomIn(zoom: unknown): number {
  return clampKnowledgeRegionFigureZoom(
    clampKnowledgeRegionFigureZoom(zoom) * KNOWLEDGE_REGION_FIGURE_ZOOM_STEP,
  );
}

export function knowledgeRegionFigureZoomOut(zoom: unknown): number {
  return clampKnowledgeRegionFigureZoom(
    clampKnowledgeRegionFigureZoom(zoom) / KNOWLEDGE_REGION_FIGURE_ZOOM_STEP,
  );
}

export function clampKnowledgeRegionFigurePan(
  pan: unknown,
  size: number,
  zoom: unknown,
): number {
  const value = typeof pan === "number" ? pan : Number(pan);
  const map = Number.isFinite(size) && size > 0 ? size : KNOWLEDGE_REGION_MAP_SIZE;
  const visible = map / clampKnowledgeRegionFigureZoom(zoom);
  const max = (map - visible) / 2;
  if (!Number.isFinite(value)) return 0;
  if (max <= 0) return 0;
  return Math.max(-max, Math.min(max, value));
}

export function knowledgeRegionFigureMapSize(size: unknown): number {
  return Number.isFinite(size) && (size as number) > 0
    ? (size as number)
    : KNOWLEDGE_REGION_MAP_SIZE;
}

export function knowledgeRegionFigureViewBox(input: {
  size?: number;
  zoom?: unknown;
  panX?: unknown;
  panY?: unknown;
}): { x: number; y: number; width: number; height: number; value: string } {
  const size = knowledgeRegionFigureMapSize(input.size);
  const zoom = clampKnowledgeRegionFigureZoom(input.zoom);
  const width = size / zoom;
  const height = size / zoom;
  const x = (size - width) / 2 + clampKnowledgeRegionFigurePan(input.panX, size, zoom);
  const y = (size - height) / 2 + clampKnowledgeRegionFigurePan(input.panY, size, zoom);
  return { x, y, width, height, value: `${x} ${y} ${width} ${height}` };
}

export function knowledgeRegionFigureClientToMap(input: {
  clientX: number;
  clientY: number;
  frame: KnowledgeRegionFigureFrameBox;
  viewBox: { x: number; y: number; width: number; height: number };
}): { x: number; y: number } {
  const width = input.frame.width || 1;
  const height = input.frame.height || 1;
  return {
    x: input.viewBox.x + ((input.clientX - input.frame.left) / width) * input.viewBox.width,
    y: input.viewBox.y + ((input.clientY - input.frame.top) / height) * input.viewBox.height,
  };
}

export function knowledgeRegionFigureWheelPixels(deltaY: number, deltaMode = 0): number {
  const dy = Number.isFinite(deltaY) ? deltaY : 0;
  if (deltaMode === 1) return dy * 16;
  if (deltaMode === 2) return dy * 800;
  return dy;
}

export function knowledgeRegionFigureZoomFromWheel(
  zoom: unknown,
  deltaY: number,
  deltaMode = 0,
): number {
  const pixels = knowledgeRegionFigureWheelPixels(deltaY, deltaMode);
  return clampKnowledgeRegionFigureZoom(
    clampKnowledgeRegionFigureZoom(zoom) *
      Math.exp(-pixels * KNOWLEDGE_REGION_FIGURE_WHEEL_SCALE),
  );
}

export function knowledgeRegionFigureZoomToward(input: {
  size?: number;
  zoom: unknown;
  panX: unknown;
  panY: unknown;
  nextZoom: unknown;
  focusX: number;
  focusY: number;
}): KnowledgeRegionFigureCamera {
  const size = knowledgeRegionFigureMapSize(input.size);
  const zoom = clampKnowledgeRegionFigureZoom(input.zoom);
  const nextZoom = clampKnowledgeRegionFigureZoom(input.nextZoom);
  const panX = clampKnowledgeRegionFigurePan(input.panX, size, zoom);
  const panY = clampKnowledgeRegionFigurePan(input.panY, size, zoom);
  const current = knowledgeRegionFigureViewBox({ size, zoom, panX, panY });
  const width = size / nextZoom;
  const t = current.width > 0 ? (input.focusX - current.x) / current.width : 0.5;
  const u = current.height > 0 ? (input.focusY - current.y) / current.height : 0.5;
  const nextPanX = clampKnowledgeRegionFigurePan(
    input.focusX - t * width - (size - width) / 2,
    size,
    nextZoom,
  );
  const nextPanY = clampKnowledgeRegionFigurePan(
    input.focusY - u * width - (size - width) / 2,
    size,
    nextZoom,
  );
  return { zoom: nextZoom, panX: nextPanX, panY: nextPanY };
}

export function knowledgeRegionFigureLerpCamera(
  from: KnowledgeRegionFigureCamera,
  to: KnowledgeRegionFigureCamera,
  t: number,
  size = KNOWLEDGE_REGION_MAP_SIZE,
): KnowledgeRegionFigureCamera {
  const u = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
  const zoom = from.zoom + (to.zoom - from.zoom) * u;
  return {
    zoom: clampKnowledgeRegionFigureZoom(zoom),
    panX: clampKnowledgeRegionFigurePan(from.panX + (to.panX - from.panX) * u, size, zoom),
    panY: clampKnowledgeRegionFigurePan(from.panY + (to.panY - from.panY) * u, size, zoom),
  };
}

export function knowledgeRegionFigurePointerIsClick(input: {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  thresholdPx?: number;
}): boolean {
  const threshold =
    typeof input.thresholdPx === "number" && Number.isFinite(input.thresholdPx)
      ? Math.max(0, input.thresholdPx)
      : KNOWLEDGE_REGION_FIGURE_CLICK_PX;
  return Math.hypot(input.endX - input.startX, input.endY - input.startY) <= threshold;
}

export function knowledgeRegionFigureHitTest<T extends { id: string; x: number; y: number }>(
  points: readonly T[],
  x: number,
  y: number,
  radius: number,
): T | null {
  const reach = Number.isFinite(radius) && radius > 0 ? radius : 0;
  let best: T | null = null;
  let bestDistance = reach;
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const point = points[index];
    if (!point) continue;
    const distance = Math.hypot(point.x - x, point.y - y);
    if (distance <= bestDistance) {
      best = point;
      bestDistance = distance;
    }
  }
  return best;
}

export function knowledgeRegionFigureHitRadius(input: {
  viewBoxWidth: number;
  frameSize: number;
  visualRadius?: number;
  minPx?: number;
}): number {
  const visual =
    typeof input.visualRadius === "number" && Number.isFinite(input.visualRadius)
      ? input.visualRadius
      : KNOWLEDGE_REGION_FIGURE_LABEL_GLYPH_RADIUS;
  const minPx =
    typeof input.minPx === "number" && Number.isFinite(input.minPx)
      ? input.minPx
      : KNOWLEDGE_REGION_FIGURE_HIT_PX;
  const frame = input.frameSize > 0 ? input.frameSize : KNOWLEDGE_REGION_MAP_SIZE;
  const box = input.viewBoxWidth > 0 ? input.viewBoxWidth : KNOWLEDGE_REGION_MAP_SIZE;
  return Math.max(visual, minPx * (box / frame));
}

export function knowledgeRegionFigureTooltipOffset(input: {
  localX: number;
  localY: number;
  frameWidth: number;
  frameHeight: number;
  width?: number;
  height?: number;
  pad?: number;
}): { x: number; y: number } {
  const pad = typeof input.pad === "number" && Number.isFinite(input.pad) ? input.pad : 8;
  const width = typeof input.width === "number" && input.width > 0 ? input.width : 220;
  const height = typeof input.height === "number" && input.height > 0 ? input.height : 32;
  const maxX = Math.max(pad, input.frameWidth - width - pad);
  const maxY = Math.max(pad, input.frameHeight - height - pad);
  let x = input.localX + 14;
  let y = input.localY + 14;
  if (x > maxX) x = input.localX - width - 10;
  if (y > maxY) y = input.localY - height - 10;
  return {
    x: Math.min(maxX, Math.max(pad, x)),
    y: Math.min(maxY, Math.max(pad, y)),
  };
}

export function knowledgeRegionFigureFocusOnPoints(
  points: readonly { x: number; y: number }[],
  size = KNOWLEDGE_REGION_MAP_SIZE,
): { zoom: number; panX: number; panY: number } {
  const map = Number.isFinite(size) && size > 0 ? size : KNOWLEDGE_REGION_MAP_SIZE;
  const valid = points.filter(
    (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
  );
  if (!valid.length) {
    return { zoom: KNOWLEDGE_REGION_FIGURE_ZOOM_FIT, panX: 0, panY: 0 };
  }
  let minX = valid[0]!.x;
  let minY = valid[0]!.y;
  let maxX = valid[0]!.x;
  let maxY = valid[0]!.y;
  for (const point of valid) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  const span = Math.max(
    maxX - minX,
    maxY - minY,
    KNOWLEDGE_REGION_FIGURE_FOCUS_MIN_SPAN,
  );
  const box = span * KNOWLEDGE_REGION_FIGURE_FOCUS_PAD;
  const zoom = clampKnowledgeRegionFigureZoom(map / box);
  const panX = clampKnowledgeRegionFigurePan((minX + maxX) / 2 - map / 2, map, zoom);
  const panY = clampKnowledgeRegionFigurePan((minY + maxY) / 2 - map / 2, map, zoom);
  return { zoom, panX, panY };
}

export function knowledgeRegionFigureLabelScale(zoom: unknown): number {
  return 1 / clampKnowledgeRegionFigureZoom(zoom);
}

export function knowledgeRegionFigureLabelTransform(
  x: number,
  y: number,
  zoom: unknown,
): string {
  return `translate(${x} ${y}) scale(${knowledgeRegionFigureLabelScale(zoom)})`;
}

export function knowledgeRegionFigureOverviewLabels(zoom: unknown): boolean {
  return clampKnowledgeRegionFigureZoom(zoom) <= KNOWLEDGE_REGION_FIGURE_ZOOM_FIT;
}

export function knowledgeRegionFigureShowSegmentLabel(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  zoom: unknown,
): boolean {
  const screen = Math.hypot(x2 - x1, y2 - y1) * clampKnowledgeRegionFigureZoom(zoom);
  return screen >= KNOWLEDGE_REGION_FIGURE_LABEL_MIN_SEGMENT;
}

export function knowledgeRegionFigureLabelOffset(
  zoom: unknown,
  mapRadius = KNOWLEDGE_REGION_FIGURE_LABEL_GLYPH_RADIUS,
  pad = KNOWLEDGE_REGION_FIGURE_LABEL_PAD,
): number {
  return mapRadius * clampKnowledgeRegionFigureZoom(zoom) + pad;
}

export function knowledgeRegionFigureStepLabelOffset(
  step: { x: number; y: number; index: number },
  steps: readonly { x: number; y: number }[],
  zoom: unknown,
): { x: number; y: number } {
  const reach = knowledgeRegionFigureLabelOffset(zoom);
  const i = Math.max(0, step.index - 1);
  const prev = steps[i - 1];
  const next = steps[i + 1];
  let dx = 0;
  let dy = -1;
  if (prev && next) {
    dx = next.x - prev.x;
    dy = next.y - prev.y;
  } else if (next) {
    dx = next.x - step.x;
    dy = next.y - step.y;
  } else if (prev) {
    dx = step.x - prev.x;
    dy = step.y - prev.y;
  }
  const len = Math.hypot(dx, dy) || 1;
  const side = step.index % 2 === 0 ? -1 : 1;
  return { x: (-dy / len) * reach * side, y: (dx / len) * reach * side };
}
