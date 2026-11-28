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

export function knowledgeRegionFigureViewBox(input: {
  size?: number;
  zoom?: unknown;
  panX?: unknown;
  panY?: unknown;
}): { x: number; y: number; width: number; height: number; value: string } {
  const size =
    Number.isFinite(input.size) && (input.size as number) > 0
      ? (input.size as number)
      : KNOWLEDGE_REGION_MAP_SIZE;
  const zoom = clampKnowledgeRegionFigureZoom(input.zoom);
  const width = size / zoom;
  const height = size / zoom;
  const x = (size - width) / 2 + clampKnowledgeRegionFigurePan(input.panX, size, zoom);
  const y = (size - height) / 2 + clampKnowledgeRegionFigurePan(input.panY, size, zoom);
  return { x, y, width, height, value: `${x} ${y} ${width} ${height}` };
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
