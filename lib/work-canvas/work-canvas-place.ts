/**
 * TAP Learning Work canvas placement: apply, merge, settle, overlap, origins.
 */
import { stripLearnerFacingWrappers } from "@/lib/session-format-wrapper";
import {
  ILE_WORK_CANVAS_OVERLAP_GAP,
  ileWorkCanvasMarkRect,
  ileWorkCanvasPositiveAreaOverlap,
  ileWorkCanvasRectsOverlap,
  type IleWorkCanvasRect,
  type IleWorkCanvasRectSource,
} from "@/lib/work-canvas/work-canvas-geometry";
import {
  BOARD_INSTRUCTION_NOTE_KEY,
  BOARD_INSTRUCTION_NOTE_LABEL,
  DEFAULT_DIMENSION,
  ILE_CHAPTER_SEED_CUSTOM_DATA_KEY,
  ILE_XAI_CANVAS_CUSTOM_DATA_KEY,
  ILE_XAI_LOADING_CUSTOM_DATA_KEY,
  ILE_XAI_LOADING_TEXT,
  ILE_XAI_NOTE_CUSTOM_DATA_KEY,
  ILE_WORK_CANVAS_TEXT_BOX_WIDTH,
  TEXT_ORIGIN_X,
  TEXT_ORIGIN_Y,
  boardInstructionNoteElements,
  convertToExcalidrawElements,
  ileWorkCanvasHasChapterSeed,
  ileWorkCanvasContentBounds,
  ileWorkCanvasFiniteOrigin,
  ileWorkCanvasXaiShapeType,
  ileWorkCanvasXaiTextWidth,
  nextXaiTextOrigin,
  normalizeExtraSkeletons,
  serializeIleWorkCanvasScene,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene,
  type IleWorkCanvasSkeleton,
  type IleXaiCanvasTurnPayload,
} from "@/lib/work-canvas/work-canvas-scene";
import {
  ILE_XAI_LOADING_BOX_HEIGHT,
  ILE_XAI_LOADING_BOX_WIDTH,
  ILE_XAI_LOADING_CLEARANCE,
  ILE_XAI_LOADING_GAP,
  isIleXaiLoadingElement,
  withIleWorkCanvasAutoLayout,
} from "@/lib/work-canvas/work-canvas-chrome";
import {
  ileXaiReplyIsCanvasJson,
  parseIleXaiCanvasTurn,
} from "@/lib/work-canvas/work-canvas-xai-parse";

/** Rectangle host for an XAI/harness caption, or the caption itself when unbound. */
export function ileWorkCanvasHostForCaption(
  elements: readonly IleWorkCanvasElement[] | null | undefined,
  caption: string,
): IleWorkCanvasElement | undefined {
  const live = elements ?? [];
  const text = live.find((el) => (el.originalText || el.text) === caption);
  if (!text) return undefined;
  if (typeof text.containerId === "string" && text.containerId) {
    return live.find((el) => el.id === text.containerId) ?? text;
  }
  if (text.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "text") {
    const groupId = Array.isArray(text.groupIds) ? text.groupIds[0] : null;
    if (groupId) {
      const body = live.find(
        (el) =>
          el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "body" &&
          Array.isArray(el.groupIds) &&
          el.groupIds.includes(groupId),
      );
      if (body) return body;
    }
  }
  return text;
}

export function isIleXaiNoteElement(el: IleWorkCanvasElement | null | undefined): boolean {
  return Boolean(el?.customData?.[ILE_XAI_NOTE_CUSTOM_DATA_KEY]);
}

/** Same Work card as the chapter seed: header bar, body bar, bound copy in each. */
export function ileWorkCanvasXaiNoteElements(input: {
  text: string;
  x: number;
  y: number;
  width?: number | null;
  label?: string | null;
  customData?: Record<string, unknown> | null;
}): { elements: IleWorkCanvasElement[]; width: number; height: number } {
  const text = String(input.text || "").trim();
  if (!text) return { elements: [], width: 0, height: 0 };
  const customData = {
    [ILE_XAI_NOTE_CUSTOM_DATA_KEY]: true,
    ...(input.customData ?? {}),
  };
  return boardInstructionNoteElements({
    text,
    x: input.x,
    y: input.y,
    label: input.label,
    textWidth: ileWorkCanvasXaiTextWidth(input.width) ?? ILE_WORK_CANVAS_TEXT_BOX_WIDTH,
    textCustomData: customData,
    bodyCustomData: customData,
  });
}

/** @deprecated Use ileWorkCanvasXaiNoteElements. Kept for existing imports. */
export function ileWorkCanvasXaiNoteSkeletons(input: {
  text: string;
  x: number;
  y: number;
  width?: number | null;
  customData?: Record<string, unknown> | null;
}): IleWorkCanvasSkeleton[] {
  return ileWorkCanvasXaiNoteElements(input).elements as IleWorkCanvasSkeleton[];
}

function ileWorkCanvasExtraNoteCaption(item: IleWorkCanvasSkeleton): string {
  const type = ileWorkCanvasXaiShapeType(item.type);
  if (type !== "text" && type !== "rectangle") return "";
  return String(item.label?.text || item.text || "").trim();
}

export function acknowledgeIleWorkCanvasXaiNotes(
  elements: readonly IleWorkCanvasElement[] | null | undefined,
  selectedIds: Record<string, boolean> | null | undefined,
): { elements: IleWorkCanvasElement[]; changed: boolean } {
  const live = [...(elements ?? [])];
  const selected = new Set(
    Object.entries(selectedIds ?? {})
      .filter(([, on]) => on)
      .map(([id]) => id),
  );
  if (!selected.size) return { elements: live, changed: false };
  const byId = new Map(live.map((el) => [el.id, el]));
  const noteIds = new Set<string>();
  for (const id of selected) {
    const el = byId.get(id);
    if (!el) continue;
    if (isIleXaiNoteElement(el)) {
      const groupId = Array.isArray(el.groupIds) ? el.groupIds[0] : null;
      if (groupId) {
        for (const other of live) {
          if (
            other.type !== "text" &&
            Array.isArray(other.groupIds) &&
            other.groupIds.includes(groupId) &&
            isIleXaiNoteElement(other)
          ) {
            noteIds.add(other.id);
          }
        }
      }
      if (el.type !== "text") noteIds.add(el.id);
      continue;
    }
    if (typeof el.containerId === "string" && el.containerId) {
      const host = byId.get(el.containerId);
      if (host && isIleXaiNoteElement(host)) noteIds.add(host.id);
    }
  }
  if (!noteIds.size) return { elements: live, changed: false };
  let changed = false;
  const next = live.map((el) => {
    if (!noteIds.has(el.id) || el.customData?.ileXaiNoteAcknowledged) return el;
    changed = true;
    return {
      ...el,
      strokeStyle: "solid",
      version: (Number(el.version) || 1) + 1,
      customData: { ...(el.customData ?? {}), ileXaiNoteAcknowledged: true },
    };
  });
  return { elements: next, changed };
}

export type IleWorkCanvasPlaceTurnOptions = {
  /** Tried when the model origin is missing or its real footprint overlaps. */
  origin?: { x?: number; y?: number } | null;
  /** In-flight drops that are not scene elements yet (loading-square slots). */
  reserved?: readonly { x: number; y: number }[] | null;
  /** Delete these ids (and bound captions) before placing. */
  replaceIds?: readonly string[] | null;
};

export type IleWorkCanvasPlacementOptions = {
  fallbackOrigin?: { x?: number; y?: number } | null;
  reserved?: readonly { x: number; y: number }[] | null;
};

function stripIleWorkCanvasReplaceIds(
  current: IleWorkCanvasScene,
  replaceIds?: readonly string[] | null,
): IleWorkCanvasScene {
  const remove = new Set((replaceIds ?? []).map((id) => String(id || "")).filter(Boolean));
  if (!remove.size) return current;
  for (const el of current.elements) {
    if (typeof el.containerId === "string" && el.containerId && remove.has(el.containerId)) {
      remove.add(el.id);
    }
  }
  return {
    ...current,
    elements: current.elements.filter((el) => !remove.has(el.id)),
    appState: {
      ...current.appState,
      selectedElementIds: {},
    },
  };
}

/** Skeleton → customData → settle. Wrappers only choose placement options. */
export function placeTurn(
  scene: IleWorkCanvasScene | null | undefined,
  payload: IleXaiCanvasTurnPayload,
  options?: IleWorkCanvasPlaceTurnOptions | null,
): IleWorkCanvasScene {
  const original = serializeIleWorkCanvasScene(scene);
  let text = stripLearnerFacingWrappers(String(payload.text || "").trim());
  let extra = normalizeExtraSkeletons(payload.elements);
  let originInput = payload.origin;
  if (ileXaiReplyIsCanvasJson(text)) {
    const parsed = parseIleXaiCanvasTurn(text);
    text = stripLearnerFacingWrappers(String(parsed.text || "").trim());
    if (extra.length === 0) extra = normalizeExtraSkeletons(parsed.elements);
    if (!ileWorkCanvasFiniteOrigin(originInput)) originInput = parsed.origin ?? originInput;
  }
  if (!text && extra.length === 0) return original;
  const current = stripIleWorkCanvasReplaceIds(original, options?.replaceIds);

  const modelOrigin = ileWorkCanvasFiniteOrigin(originInput);
  const fallbackOrigin = ileWorkCanvasFiniteOrigin(options?.origin);
  const candidates: { x: number; y: number }[] = [];
  if (modelOrigin) candidates.push(modelOrigin);
  if (
    fallbackOrigin &&
    (!modelOrigin || fallbackOrigin.x !== modelOrigin.x || fallbackOrigin.y !== modelOrigin.y)
  ) {
    candidates.push(fallbackOrigin);
  }
  if (!candidates.length) candidates.push(nextXaiTextOrigin(current.elements));

  const turnId = String(payload.turnId || `turn-${Date.now()}`);
  const noteLabel =
    String(payload.label || "").trim() || BOARD_INSTRUCTION_NOTE_LABEL;
  const customData = {
    [ILE_XAI_CANVAS_CUSTOM_DATA_KEY]: true,
    turnId,
    author: "xai",
  };
  const materialize = (origin: { x: number; y: number }): IleWorkCanvasElement[] => {
    const out: IleWorkCanvasElement[] = [];
    let extraY = origin.y;
    if (text) {
      const notes = ileWorkCanvasXaiNoteElements({
        text,
        x: origin.x,
        y: origin.y,
        width: payload.textWidth,
        label: noteLabel,
        customData,
      });
      out.push(...notes.elements);
      extraY = origin.y + notes.height + 16;
    }
    for (const item of extra) {
      const x = item.x == null ? origin.x : Number(item.x);
      const y = item.y == null ? extraY : Number(item.y);
      const caption = ileWorkCanvasExtraNoteCaption(item);
      const itemData = { ...customData, ...(item.customData ?? {}) };
      if (caption) {
        const notes = ileWorkCanvasXaiNoteElements({
          text: caption,
          x,
          y,
          width: item.width,
          label: noteLabel,
          customData: itemData,
        });
        out.push(...notes.elements);
        extraY = y + notes.height + 16;
        continue;
      }
      const converted = convertToExcalidrawElements([
        {
          ...item,
          x,
          y,
          customData: itemData,
        },
      ]);
      out.push(...converted);
      extraY = y + (Number(item.height) || Number(converted[0]?.height) || DEFAULT_DIMENSION) + 16;
    }
    return out;
  };

  const obstacles = ileWorkCanvasPlacementObstacles(current.elements, options?.reserved);
  let incoming: IleWorkCanvasElement[] | null = null;
  for (const origin of candidates) {
    const built = separateIleWorkCanvasGroupOverlaps(materialize(origin));
    if (!ileWorkCanvasIncomingOverlapsObstacles(built, obstacles)) {
      incoming = built;
      break;
    }
  }
  if (!incoming) {
    incoming = settleIleWorkCanvasIncoming(materialize(candidates[0]!), obstacles);
  }
  return withIleWorkCanvasAutoLayout({
    elements: [...current.elements, ...incoming],
    appState: current.appState,
    files: current.files,
  });
}

export function applyIleXaiTurnToWorkCanvas(
  scene: IleWorkCanvasScene | null | undefined,
  payload: IleXaiCanvasTurnPayload,
  options?: IleWorkCanvasPlacementOptions | null,
): IleWorkCanvasScene {
  return placeTurn(scene, payload, {
    origin: options?.fallbackOrigin,
    reserved: options?.reserved,
  });
}

/**
 * Chat commit. The snapshot is what the model saw. When the reply lands on
 * the focused board, place it on the live scene so marks drawn during the
 * request are obstacles, not something the reply overwrites.
 */
export function applyIleXaiTurnAtCommit(input: {
  snapshot: IleWorkCanvasScene | null | undefined;
  live?: IleWorkCanvasScene | null;
  applyLive: boolean;
  payload: IleXaiCanvasTurnPayload;
}): { scene: IleWorkCanvasScene; appended: IleWorkCanvasElement[] } {
  const base = serializeIleWorkCanvasScene(
    input.applyLive ? (input.live ?? input.snapshot) : input.snapshot,
  );
  const scene = placeTurn(base, input.payload);
  const baseIds = new Set(base.elements.map((el) => el.id));
  return {
    scene,
    appended: scene.elements.filter((el) => !baseIds.has(el.id)),
  };
}

function ileWorkCanvasCollisionMembers(
  incoming: readonly IleWorkCanvasElement[],
): IleWorkCanvasElement[] {
  return incoming.filter((el) => !el.isDeleted);
}

function ileWorkCanvasObstacleRects(
  elements: readonly IleWorkCanvasRectSource[],
): IleWorkCanvasRect[] {
  const rects: { minX: number; minY: number; maxX: number; maxY: number }[] = [];
  for (const el of elements) {
    if (el?.isDeleted) continue;
    const rect = ileWorkCanvasMarkRect(el);
    if (rect) rects.push(rect);
  }
  return rects;
}

function ileWorkCanvasCollisionFootprint(
  incoming: readonly IleWorkCanvasElement[],
): IleWorkCanvasRect | null {
  let footprint: { minX: number; minY: number; maxX: number; maxY: number } | null = null;
  for (const el of ileWorkCanvasCollisionMembers(incoming)) {
    const rect = ileWorkCanvasMarkRect(el);
    if (!rect) continue;
    if (!footprint) {
      footprint = { ...rect };
      continue;
    }
    footprint.minX = Math.min(footprint.minX, rect.minX);
    footprint.minY = Math.min(footprint.minY, rect.minY);
    footprint.maxX = Math.max(footprint.maxX, rect.maxX);
    footprint.maxY = Math.max(footprint.maxY, rect.maxY);
  }
  return footprint;
}

export function ileWorkCanvasIncomingOverlapsObstacles(
  incoming: readonly IleWorkCanvasElement[],
  obstacles: readonly IleWorkCanvasRectSource[],
): boolean {
  const obstacleRects = ileWorkCanvasObstacleRects(obstacles);
  if (!obstacleRects.length) return false;
  const members = ileWorkCanvasCollisionMembers(incoming);
  for (const el of members) {
    const rect = ileWorkCanvasMarkRect(el);
    if (!rect) continue;
    for (const other of obstacleRects) {
      if (ileWorkCanvasPositiveAreaOverlap(rect, other)) return true;
    }
  }
  return false;
}

const ILE_WORK_CANVAS_CONNECTOR_TYPES = new Set(["arrow", "line", "freedraw"]);

function ileWorkCanvasUnionRects(
  rects: readonly (IleWorkCanvasRect | null | undefined)[],
): IleWorkCanvasRect | null {
  let bounds: IleWorkCanvasRect | null = null;
  for (const rect of rects) {
    if (!rect) continue;
    if (!bounds) {
      bounds = { ...rect };
      continue;
    }
    bounds.minX = Math.min(bounds.minX, rect.minX);
    bounds.minY = Math.min(bounds.minY, rect.minY);
    bounds.maxX = Math.max(bounds.maxX, rect.maxX);
    bounds.maxY = Math.max(bounds.maxY, rect.maxY);
  }
  return bounds;
}

function ileWorkCanvasPointInsideRect(
  point: { x: number; y: number },
  rect: IleWorkCanvasRect,
): boolean {
  return point.x >= rect.minX && point.x <= rect.maxX && point.y >= rect.minY && point.y <= rect.maxY;
}

function ileWorkCanvasShiftMark(
  el: IleWorkCanvasElement,
  labels: readonly IleWorkCanvasElement[],
  dx: number,
  dy: number,
): void {
  if (dx === 0 && dy === 0) return;
  el.x += dx;
  el.y += dy;
  for (const label of labels) {
    label.x += dx;
    label.y += dy;
  }
}

/**
 * Pull boxes, text, and other solids in one XAI reply off each other.
 * A caption stays inside its own shape and moves with that shape.
 * The shape's footprint includes the caption, so the next mark clears both.
 * A frame keeps the marks that started inside it and grows if they move out.
 * Arrows, lines, and freedraw may cross marks; an arrow that started on a
 * moved shape shifts with that shape.
 */
export function separateIleWorkCanvasGroupOverlaps(
  incoming: readonly IleWorkCanvasElement[],
): IleWorkCanvasElement[] {
  const list = incoming.map((el) => ({ ...el }));
  const ids = new Set(list.map((el) => el.id));
  const labelsByContainer = new Map<string, IleWorkCanvasElement[]>();
  const frames: IleWorkCanvasElement[] = [];
  const connectors: IleWorkCanvasElement[] = [];
  const solids: IleWorkCanvasElement[] = [];
  const noteFollowers = new Map<string, IleWorkCanvasElement[]>();
  const notePartIds = new Set<string>();
  const notesByGroup = new Map<string, IleWorkCanvasElement[]>();
  for (const el of list) {
    if (el.isDeleted || !el.customData?.[BOARD_INSTRUCTION_NOTE_KEY]) continue;
    const groupId = Array.isArray(el.groupIds) ? String(el.groupIds[0] || "") : "";
    if (!groupId) continue;
    const bucket = notesByGroup.get(groupId) ?? [];
    bucket.push(el);
    notesByGroup.set(groupId, bucket);
  }
  for (const members of notesByGroup.values()) {
    const body =
      members.find((el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "body") ?? members[0];
    const others = members.filter((el) => el.id !== body.id);
    noteFollowers.set(body.id, others);
    for (const el of others) notePartIds.add(el.id);
  }
  for (const el of list) {
    if (el.isDeleted) continue;
    if (el.type === "frame") {
      frames.push(el);
      continue;
    }
    if (ILE_WORK_CANVAS_CONNECTOR_TYPES.has(el.type)) {
      connectors.push(el);
      continue;
    }
    const containerId = String(el.containerId || "");
    if (containerId && ids.has(containerId)) {
      const bucket = labelsByContainer.get(containerId) ?? [];
      bucket.push(el);
      labelsByContainer.set(containerId, bucket);
      continue;
    }
    if (notePartIds.has(el.id)) continue;
    solids.push(el);
  }
  for (const [bodyId, others] of noteFollowers) {
    const bucket = labelsByContainer.get(bodyId) ?? [];
    for (const el of others) {
      if (!bucket.includes(el)) bucket.push(el);
    }
    labelsByContainer.set(bodyId, bucket);
  }

  const labelsFor = (el: IleWorkCanvasElement): IleWorkCanvasElement[] =>
    labelsByContainer.get(el.id) ?? [];
  const unitRect = (el: IleWorkCanvasElement): IleWorkCanvasRect | null =>
    ileWorkCanvasUnionRects([
      ileWorkCanvasMarkRect(el),
      ...labelsFor(el).map((label) => ileWorkCanvasMarkRect(label)),
    ]);

  const originXY = new Map(list.map((el) => [el.id, { x: el.x, y: el.y }]));
  const originalUnit = new Map<string, IleWorkCanvasRect>();
  for (const el of solids) {
    const rect = unitRect(el);
    if (rect) originalUnit.set(el.id, rect);
  }
  const originalFrame = new Map<string, IleWorkCanvasRect>();
  for (const frame of frames) {
    const rect = ileWorkCanvasMarkRect(frame);
    if (rect) originalFrame.set(frame.id, rect);
  }

  const childOf = new Map<string, string>();
  for (const el of solids) {
    const rect = originalUnit.get(el.id);
    if (!rect) continue;
    const center = { x: (rect.minX + rect.maxX) / 2, y: (rect.minY + rect.maxY) / 2 };
    const host = frames.find((frame) => {
      const bounds = originalFrame.get(frame.id);
      return bounds ? ileWorkCanvasPointInsideRect(center, bounds) : false;
    });
    if (host) childOf.set(el.id, host.id);
  }
  const parentFrameIds = new Set(childOf.values());
  for (const frame of frames) {
    if (parentFrameIds.has(frame.id)) continue;
    solids.push(frame);
    const rect = unitRect(frame);
    if (rect) originalUnit.set(frame.id, rect);
  }

  const gap = ILE_WORK_CANVAS_OVERLAP_GAP;
  const pack = (
    items: readonly IleWorkCanvasElement[],
    extra: readonly IleWorkCanvasRect[],
  ) => {
    const placed: IleWorkCanvasRect[] = extra.map((rect) => ({ ...rect }));
    const ordered = [...items].sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id));
    for (const el of ordered) {
      const labels = labelsFor(el);
      for (let guard = 0; guard < 64; guard += 1) {
        const rect = unitRect(el);
        if (!rect) break;
        const hit = placed.find((other) => ileWorkCanvasRectsOverlap(rect, other, gap));
        if (!hit) {
          placed.push(rect);
          break;
        }
        const dy = Math.max(gap, hit.maxY + gap - rect.minY);
        ileWorkCanvasShiftMark(el, labels, 0, dy);
      }
    }
  };

  pack(solids, []);

  for (const frame of frames) {
    if (!parentFrameIds.has(frame.id)) continue;
    const kids = solids.filter((el) => childOf.get(el.id) === frame.id);
    const union = ileWorkCanvasUnionRects(kids.map((kid) => unitRect(kid)));
    const current = ileWorkCanvasMarkRect(frame);
    if (!union || !current) continue;
    const minX = Math.min(current.minX, union.minX - gap);
    const minY = Math.min(current.minY, union.minY - gap);
    const maxX = Math.max(current.maxX, union.maxX + gap);
    const maxY = Math.max(current.maxY, union.maxY + gap);
    frame.x = minX;
    frame.y = minY;
    frame.width = maxX - minX;
    frame.height = maxY - minY;
  }

  const childRects = solids
    .filter((el) => childOf.has(el.id))
    .map((el) => unitRect(el))
    .filter((rect): rect is IleWorkCanvasRect => Boolean(rect));
  const frameRects = frames
    .filter((frame) => parentFrameIds.has(frame.id))
    .map((frame) => unitRect(frame))
    .filter((rect): rect is IleWorkCanvasRect => Boolean(rect));
  pack(
    solids.filter((el) => !childOf.has(el.id)),
    [...childRects, ...frameRects],
  );

  for (const el of connectors) {
    const start = originXY.get(el.id);
    if (!start) continue;
    const host = solids.find((solid) => {
      const rect = originalUnit.get(solid.id);
      return rect ? ileWorkCanvasPointInsideRect(start, rect) : false;
    });
    const origin = host ? originXY.get(host.id) : null;
    if (!host || !origin) continue;
    ileWorkCanvasShiftMark(el, [], host.x - origin.x, host.y - origin.y);
  }

  return list;
}

function translateIleWorkCanvasElements(
  elements: readonly IleWorkCanvasElement[],
  dx: number,
  dy: number,
): IleWorkCanvasElement[] {
  if (dx === 0 && dy === 0) return elements.slice();
  return elements.map((el) => ({ ...el, x: el.x + dx, y: el.y + dy }));
}

type IleWorkCanvasBox = { x: number; y: number; width: number; height: number; isDeleted?: boolean };

/** How far placement will walk before it drops a mark off the current cluster. */
const ILE_WORK_CANVAS_PLACEMENT_RINGS = 28;
const ILE_WORK_CANVAS_PLACEMENT_STEPS = 64;

function ileWorkCanvasUnionRect(rects: readonly IleWorkCanvasRect[]): IleWorkCanvasRect | null {
  let bounds: { minX: number; minY: number; maxX: number; maxY: number } | null = null;
  for (const rect of rects) {
    if (!bounds) {
      bounds = { ...rect };
      continue;
    }
    bounds.minX = Math.min(bounds.minX, rect.minX);
    bounds.minY = Math.min(bounds.minY, rect.minY);
    bounds.maxX = Math.max(bounds.maxX, rect.maxX);
    bounds.maxY = Math.max(bounds.maxY, rect.maxY);
  }
  return bounds;
}

function ileWorkCanvasBoxMisses(
  slot: { x: number; y: number },
  boxW: number,
  boxH: number,
  obstacles: readonly IleWorkCanvasRect[],
): boolean {
  const box = {
    minX: slot.x,
    minY: slot.y,
    maxX: slot.x + boxW,
    maxY: slot.y + boxH,
  };
  return !obstacles.some((rect) => ileWorkCanvasPositiveAreaOverlap(box, rect));
}

/**
 * A free top-left even when it sits outside the visible board.
 * Walks below, then to the right, then left, then above the obstacle union.
 */
function ileWorkCanvasFirstClearSlot(input: {
  obstacles: readonly IleWorkCanvasRect[];
  boxW: number;
  boxH: number;
  gap: number;
}): { x: number; y: number } {
  const bounds = ileWorkCanvasUnionRect(input.obstacles);
  const boxW = Math.max(1, input.boxW);
  const boxH = Math.max(1, input.boxH);
  const gap = input.gap > 0 ? input.gap : ILE_XAI_LOADING_GAP;
  if (!bounds) return { x: TEXT_ORIGIN_X, y: TEXT_ORIGIN_Y };
  for (let step = 0; step < ILE_WORK_CANVAS_PLACEMENT_STEPS; step += 1) {
    const slots = [
      { x: bounds.minX, y: bounds.maxY + gap + step * (boxH + gap) },
      { x: bounds.maxX + gap + step * (boxW + gap), y: bounds.minY },
      { x: bounds.minX - boxW - gap - step * (boxW + gap), y: bounds.minY },
      { x: bounds.minX, y: bounds.minY - boxH - gap - step * (boxH + gap) },
    ];
    for (const slot of slots) {
      if (ileWorkCanvasBoxMisses(slot, boxW, boxH, input.obstacles)) {
        return { x: Math.round(slot.x), y: Math.round(slot.y) };
      }
    }
  }
  return {
    x: Math.round(bounds.minX),
    y: Math.round(bounds.maxY + gap + ILE_WORK_CANVAS_PLACEMENT_STEPS * (boxH + gap)),
  };
}

/**
 * Free top-left for a new group. Prefers a spot tucked against the cluster
 * (usually just underneath) over a jump a full box-width to the right.
 * If the nearby rings are full, the spot may sit off the visible board.
 */
export function ileWorkCanvasClusteredOrigin(input: {
  elements?: readonly IleWorkCanvasBox[] | null;
  box: { width: number; height: number };
  gap?: number;
}): { x: number; y: number } {
  const boxW = Math.max(1, Number(input.box.width) || ILE_XAI_LOADING_BOX_WIDTH);
  const boxH = Math.max(1, Number(input.box.height) || ILE_XAI_LOADING_BOX_HEIGHT);
  const gap = Number(input.gap) > 0 ? Number(input.gap) : ILE_XAI_LOADING_GAP;
  const live = (input.elements ?? []).filter((el) => !el.isDeleted);
  const obstacles = ileWorkCanvasObstacleRects(live);
  const bounds = ileWorkCanvasUnionRect(obstacles);
  if (!bounds) return { x: TEXT_ORIGIN_X, y: TEXT_ORIGIN_Y };
  const clusterMidX = (bounds.minX + bounds.maxX) / 2;
  const clusterMidY = (bounds.minY + bounds.maxY) / 2;
  const step = Math.max(gap, 36);
  const candidates: { x: number; y: number }[] = [];
  for (let ring = 0; ring < ILE_WORK_CANVAS_PLACEMENT_RINGS; ring += 1) {
    const yBelow = bounds.maxY + gap + ring * step;
    const yAbove = bounds.minY - boxH - gap - ring * step;
    const xRight = bounds.maxX + gap + ring * step;
    const xLeft = bounds.minX - boxW - gap - ring * step;
    const xAligned = bounds.minX;
    const xCentered = clusterMidX - boxW / 2;
    candidates.push(
      { x: xAligned, y: yBelow },
      { x: xCentered, y: yBelow },
      { x: xRight, y: bounds.minY },
      { x: xRight, y: bounds.maxY - boxH },
      { x: xLeft, y: bounds.minY },
      { x: xAligned, y: yAbove },
      { x: xCentered, y: yAbove },
    );
  }
  let best: { x: number; y: number; score: number } | null = null;
  for (const slot of candidates) {
    const box = {
      minX: slot.x,
      minY: slot.y,
      maxX: slot.x + boxW,
      maxY: slot.y + boxH,
    };
    if (obstacles.some((rect) => ileWorkCanvasPositiveAreaOverlap(box, rect))) continue;
    const growX =
      Math.max(0, box.maxX - bounds.maxX) + Math.max(0, bounds.minX - box.minX);
    const growY =
      Math.max(0, box.maxY - bounds.maxY) + Math.max(0, bounds.minY - box.minY);
    const dist = Math.hypot(slot.x + boxW / 2 - clusterMidX, slot.y + boxH / 2 - clusterMidY);
    const score = growX * 4 + growY + dist * 0.05;
    if (!best || score < best.score) best = { x: slot.x, y: slot.y, score };
  }
  if (best) return { x: Math.round(best.x), y: Math.round(best.y) };
  return ileWorkCanvasFirstClearSlot({
    obstacles,
    boxW,
    boxH,
    gap,
  });
}

/** Ids to select when a generated group should take the canvas focus. */
export function ileWorkCanvasSelectionIds(
  elements: readonly { id?: string | null; isDeleted?: boolean }[] | null | undefined,
): Record<string, true> {
  const ids: Record<string, true> = {};
  for (const el of elements ?? []) {
    const id = String(el?.id || "").trim();
    if (!id || el?.isDeleted) continue;
    ids[id] = true;
  }
  return ids;
}

/**
 * One placement step for every mode. Keeps a group whose real bounds miss
 * live obstacles. Otherwise slides the whole group, bound text included,
 * so internal offsets stay put. The new spot stays against the cluster.
 */
export function settleIleWorkCanvasIncoming(
  incoming: readonly IleWorkCanvasElement[],
  obstacles: readonly IleWorkCanvasRectSource[],
): IleWorkCanvasElement[] {
  const list = separateIleWorkCanvasGroupOverlaps(incoming);
  if (!list.length) return list;
  if (!ileWorkCanvasIncomingOverlapsObstacles(list, obstacles)) return list;
  const footprint = ileWorkCanvasCollisionFootprint(list);
  if (!footprint) return list;
  const width = footprint.maxX - footprint.minX;
  const height = footprint.maxY - footprint.minY;
  const clustered = ileWorkCanvasClusteredOrigin({
    elements: obstacles,
    box: { width, height },
  });
  const tucked = translateIleWorkCanvasElements(
    list,
    clustered.x - footprint.minX,
    clustered.y - footprint.minY,
  );
  if (!ileWorkCanvasIncomingOverlapsObstacles(tucked, obstacles)) return tucked;
  const slot = ileWorkCanvasFirstClearSlot({
    obstacles: ileWorkCanvasObstacleRects(obstacles),
    boxW: width,
    boxH: height,
    gap: ILE_XAI_LOADING_GAP,
  });
  return translateIleWorkCanvasElements(
    list,
    slot.x - footprint.minX,
    slot.y - footprint.minY,
  );
}

/** Drop a second chapter-seed Work card when the board already has one. */
export function omitDuplicateChapterSeedIncoming(
  existing: readonly IleWorkCanvasElement[],
  incoming: readonly IleWorkCanvasElement[],
): IleWorkCanvasElement[] {
  if (!ileWorkCanvasHasChapterSeed(existing)) return incoming.slice();
  const dropGroups = new Set<string>();
  const dropIds = new Set<string>();
  for (const el of incoming) {
    if (!el || el.customData?.[ILE_CHAPTER_SEED_CUSTOM_DATA_KEY] !== true) continue;
    if (el.id) dropIds.add(el.id);
    for (const groupId of el.groupIds ?? []) {
      if (groupId) dropGroups.add(String(groupId));
    }
  }
  if (!dropGroups.size && !dropIds.size) return incoming.slice();
  return incoming.filter((el) => {
    if (!el) return false;
    if (el.id && dropIds.has(el.id)) return false;
    return !(el.groupIds ?? []).some((groupId) => dropGroups.has(String(groupId)));
  });
}

/**
 * Paste host commit: drop ids, then slide the new group off whatever is
 * already on the live board. Marks that appeared after a snapshot stay put.
 */
export function pasteIleWorkCanvasElements(input: {
  existing?: readonly IleWorkCanvasElement[] | null;
  incoming?: readonly IleWorkCanvasElement[] | null;
  removeIds?: readonly string[] | null;
}): IleWorkCanvasElement[] {
  const remove = new Set((input.removeIds ?? []).map((id) => String(id || "")).filter(Boolean));
  const kept = (input.existing ?? []).filter((el) => el && (!el.id || !remove.has(el.id)));
  const keptIds = new Set(kept.map((el) => el.id));
  const uniqueIncoming = omitDuplicateChapterSeedIncoming(kept, input.incoming ?? []);
  const toAdd = uniqueIncoming.filter(
    (el) => el && typeof el === "object" && (!el.id || !keptIds.has(el.id)),
  );
  if (!toAdd.length) return kept.slice();
  const settled = settleIleWorkCanvasIncoming(
    toAdd,
    kept.filter((el) => !el.isDeleted),
  );
  return [...kept, ...settled];
}

function ileWorkCanvasPlacementObstacles(
  existing: readonly IleWorkCanvasElement[],
  reserved?: readonly { x: number; y: number }[] | null,
): Array<Pick<IleWorkCanvasElement, "x" | "y" | "width" | "height" | "isDeleted">> {
  return [
    ...existing.filter((el) => !el.isDeleted),
    ...ileWorkCanvasOriginOccupants(reserved),
  ];
}

function ileWorkCanvasLoadingSlots(
  near: { minX: number; minY: number; maxX: number; maxY: number },
  boxW: number,
  boxH: number,
  gap: number,
): { x: number; y: number }[] {
  return [
    { x: near.maxX + gap, y: near.minY },
    { x: near.minX, y: near.maxY + gap },
    { x: near.minX - boxW - gap, y: near.minY },
    { x: near.minX, y: near.minY - boxH - gap },
    { x: near.maxX + gap, y: near.maxY + gap },
    { x: near.minX - boxW - gap, y: near.maxY + gap },
    { x: near.maxX + gap, y: near.minY - boxH - gap },
    { x: near.minX - boxW - gap, y: near.minY - boxH - gap },
  ];
}

/** Place a box in empty space beside the closest cluster, skipping overlaps. */
export function ileWorkCanvasEmptyNearbyOrigin(input: {
  elements?: readonly Pick<IleWorkCanvasElement, "x" | "y" | "width" | "height" | "isDeleted">[] | null;
  near?: readonly Pick<IleWorkCanvasElement, "x" | "y" | "width" | "height" | "isDeleted">[] | null;
  box?: { width?: number; height?: number };
  gap?: number;
}): { x: number; y: number } {
  const boxW = Number(input.box?.width) || ILE_XAI_LOADING_BOX_WIDTH;
  const boxH = Number(input.box?.height) || ILE_XAI_LOADING_BOX_HEIGHT;
  const gap = Number(input.gap) > 0 ? Number(input.gap) : ILE_XAI_LOADING_GAP;
  const nearBounds =
    ileWorkCanvasContentBounds(input.near ?? []) ??
    ileWorkCanvasContentBounds(input.elements ?? []);
  if (!nearBounds) return { x: TEXT_ORIGIN_X, y: TEXT_ORIGIN_Y };
  const obstacles = (input.elements ?? input.near ?? [])
    .filter((el) => !el.isDeleted)
    .map((el) => ileWorkCanvasMarkRect(el))
    .filter((rect): rect is NonNullable<typeof rect> => Boolean(rect));
  const clearance = ILE_XAI_LOADING_CLEARANCE;
  for (let ring = 1; ring <= ILE_WORK_CANVAS_PLACEMENT_RINGS; ring += 1) {
    for (const slot of ileWorkCanvasLoadingSlots(nearBounds, boxW, boxH, gap * ring)) {
      const box = {
        minX: slot.x,
        minY: slot.y,
        maxX: slot.x + boxW,
        maxY: slot.y + boxH,
      };
      if (obstacles.some((rect) => ileWorkCanvasRectsOverlap(box, rect, clearance))) continue;
      return { x: Math.round(slot.x), y: Math.round(slot.y) };
    }
  }
  const obstacleRects = (input.elements ?? input.near ?? [])
    .filter((el) => !el.isDeleted)
    .map((el) => ileWorkCanvasMarkRect(el))
    .filter((rect): rect is NonNullable<typeof rect> => Boolean(rect));
  return ileWorkCanvasFirstClearSlot({
    obstacles: obstacleRects,
    boxW,
    boxH,
    gap,
  });
}

/** Treat in-flight wait boxes as occupied so parallel asks do not share an origin. */
export function ileWorkCanvasOriginOccupants(
  origins: readonly { x: number; y: number }[] | null | undefined,
  box?: { width?: number; height?: number },
): Array<Pick<IleWorkCanvasElement, "id" | "x" | "y" | "width" | "height" | "isDeleted">> {
  const width = Number(box?.width) || ILE_XAI_LOADING_BOX_WIDTH;
  const height = Number(box?.height) || ILE_XAI_LOADING_BOX_HEIGHT;
  return (origins ?? []).map((origin, index) => ({
    id: `ile-origin-slot-${index}`,
    x: origin.x,
    y: origin.y,
    width,
    height,
    isDeleted: false,
  }));
}

export function ileWorkCanvasEmptyNearbyOriginWithReserved(input: {
  elements?: readonly Pick<IleWorkCanvasElement, "x" | "y" | "width" | "height" | "isDeleted">[] | null;
  reserved?: readonly { x: number; y: number }[] | null;
  near?: readonly Pick<IleWorkCanvasElement, "x" | "y" | "width" | "height" | "isDeleted">[] | null;
  box?: { width?: number; height?: number };
  gap?: number;
}): { x: number; y: number } {
  return ileWorkCanvasEmptyNearbyOrigin({
    ...input,
    elements: [...(input.elements ?? []), ...ileWorkCanvasOriginOccupants(input.reserved, input.box)],
  });
}

/**
 * Append an XAI turn onto the live board. Parallel asks must pass the current
 * scene (not the snapshot from when the prompt was sent) or later replies
 * replace earlier ones.
 */
export function mergeIleXaiTurnOntoLiveWorkCanvas(
  liveScene: IleWorkCanvasScene | null | undefined,
  payload: IleXaiCanvasTurnPayload,
  input?: {
    fallbackOrigin?: { x?: number; y?: number } | null;
    reserved?: readonly { x: number; y: number }[] | null;
  },
): IleWorkCanvasScene {
  const current = serializeIleWorkCanvasScene(liveScene);
  const origin =
    ileWorkCanvasFiniteOrigin(input?.fallbackOrigin) ??
    ileWorkCanvasEmptyNearbyOriginWithReserved({
      elements: current.elements,
      reserved: input?.reserved,
    });
  return placeTurn(current, payload, {
    origin,
    reserved: input?.reserved,
  });
}

export function ileWorkCanvasReplyOriginFromSelection(
  elements: readonly Pick<IleWorkCanvasElement, "x" | "y" | "width" | "height" | "isDeleted">[],
  sceneElements?: readonly Pick<IleWorkCanvasElement, "x" | "y" | "width" | "height" | "isDeleted">[] | null,
): { x: number; y: number } {
  return ileWorkCanvasEmptyNearbyOrigin({
    elements: sceneElements ?? elements,
    near: elements,
  });
}

export function createIleXaiLoadingPlaceholder(input: {
  x: number;
  y: number;
  turnId: string;
}): IleWorkCanvasElement {
  const converted = convertToExcalidrawElements([
    {
      type: "text",
      text: ILE_XAI_LOADING_TEXT,
      x: input.x,
      y: input.y,
      width: ILE_WORK_CANVAS_TEXT_BOX_WIDTH,
      autoResize: false,
      customData: {
        [ILE_XAI_LOADING_CUSTOM_DATA_KEY]: true,
        [ILE_XAI_CANVAS_CUSTOM_DATA_KEY]: true,
        turnId: input.turnId,
        author: "xai",
        pending: true,
      },
    },
  ]);
  return converted[0]!;
}

export function replaceIleXaiLoadingPlaceholder(
  scene: IleWorkCanvasScene | null | undefined,
  turnId: string,
  payload: IleXaiCanvasTurnPayload,
): IleWorkCanvasScene {
  const current = serializeIleWorkCanvasScene(scene);
  const loading = current.elements.find(
    (el) => isIleXaiLoadingElement(el) && el.customData?.turnId === turnId,
  );
  const rest = loading
    ? current.elements.filter((el) => el.id !== loading.id)
    : current.elements;
  return placeTurn(
    { ...current, elements: rest },
    { ...payload, turnId },
    { origin: loading ? { x: loading.x, y: loading.y } : null },
  );
}
