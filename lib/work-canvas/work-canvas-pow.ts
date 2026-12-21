/**
 * Shared TAP Learning + TAP Work-canvas Proof of Work.
 * Pure scene-diff classifier + upload-item builder so hosts do not fork
 * `tool_name` / `tool_action` and tests do not mount Excalidraw.
 */
import { ILE_EXCALIDRAW_POW_TOOLS } from "@/lib/work-canvas/work-canvas-prompts";
import {
  ileWorkCanvasHasLiveElements,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas-scene";
import {
  ileWorkCanvasPointerBusy,
  ileWorkCanvasZoomValue,
} from "@/lib/work-canvas/work-canvas-chrome";
import type { IleProofOfWorkUploadItem } from "@/lib/session-pow-item";
import { DIGITAL_CANVAS_POW_MODEL_ID } from "@/lib/pow-models/digital-canvas-v1";
import type { KeystrokeCadenceBurst } from "@/lib/pow-models/keystroke-cadence";

export const ILE_WORK_CANVAS_POW_TOOL_NAME = "canvas" as const;

/** Draw, edit, and free-text prompt actions. Command ids are appended below. */
export const ILE_WORK_CANVAS_USE_AND_PROMPT_ACTIONS = [
  "draw_text",
  "draw_freedraw",
  "draw_rectangle",
  "draw_diamond",
  "draw_ellipse",
  "draw_arrow",
  "draw_line",
  "draw_image",
  "draw_frame",
  "erase",
  "delete",
  "move",
  "rotate",
  "multi_select",
  "pan",
  "zoom",
  "hover",
  "paste",
  "undo",
  "redo",
  "keystroke_cadence",
  "window_focus",
  "window_blur",
  "visibility_change",
  "behavior_batch",
  "expand_more",
  "board_prompt",
] as const;

/** Canvas command buttons. Each id is its own `tool_action`, not `expand_more`.
 * Pretty/Connect (removed in unsys-canvas 0.8.0) and Questions/Marker remain
 * absent: `pow-v1` has no matching actions, so those `command:run` rows are
 * dropped instead of sending a row the embeddings host would reject. `draw`
 * stays the PoW id for the UI label Run.
 */
export const ILE_WORK_CANVAS_COMMAND_POW_IDS = [
  "focus",
  "next",
  "simplify",
  "breakdown",
  "concepts",
  "draw",
  "refactor",
] as const;

/** Retired canvas commands. Stored rows may still use these ids. They are not on the canvas. */
export const ILE_WORK_CANVAS_RETIRED_COMMAND_POW_IDS = [
  "ask",
  "check",
  "declutter",
  "suggest-insight",
  "rephrase",
  "join",
  "elaborate",
  "selective-compression",
  "clear-overlaps",
  "split",
  "define",
  "answer",
] as const;

export type IleWorkCanvasCommandPowId = (typeof ILE_WORK_CANVAS_COMMAND_POW_IDS)[number];

/** Speech written onto the board. Not draw_text and not a speech segment. */
export const ILE_WORK_CANVAS_DICTATE_ACTION = "dictate" as const;

export const ILE_WORK_CANVAS_POW_ACTIONS = [
  ...ILE_WORK_CANVAS_USE_AND_PROMPT_ACTIONS,
  ...ILE_WORK_CANVAS_COMMAND_POW_IDS,
  ...ILE_WORK_CANVAS_RETIRED_COMMAND_POW_IDS,
  ILE_WORK_CANVAS_DICTATE_ACTION,
] as const;

export type IleWorkCanvasPowAction = (typeof ILE_WORK_CANVAS_POW_ACTIONS)[number];

const POW_ACTION_SET = new Set<string>(ILE_WORK_CANVAS_POW_ACTIONS);
const COMMAND_POW_ID_SET = new Set<string>(ILE_WORK_CANVAS_COMMAND_POW_IDS);

const ELEMENT_DRAW_ACTION: Record<string, IleWorkCanvasPowAction> = {
  text: "draw_text",
  freedraw: "draw_freedraw",
  rectangle: "draw_rectangle",
  diamond: "draw_diamond",
  ellipse: "draw_ellipse",
  arrow: "draw_arrow",
  line: "draw_line",
  image: "draw_image",
  frame: "draw_frame",
  eraser: "erase",
};

const POS_EPS = 0.5;
const ANGLE_EPS = 0.01;
const ZOOM_EPS = 0.001;

export type IleWorkCanvasPowEvent = {
  toolName: typeof ILE_WORK_CANVAS_POW_TOOL_NAME;
  toolAction: IleWorkCanvasPowAction;
  metadata: Record<string, unknown>;
};

export type IleWorkCanvasAskPowKind = "expand_more" | "board_prompt";

/** Full prompt text for a persisted row. Trim edges only — never slice. */
function canvasPowPromptText(prompt: string | null | undefined): string {
  return String(prompt ?? "").trim();
}

function normalizeToolToken(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/^tool_/, "")
    .replace(/\s+/g, "_");
}

export function ileWorkCanvasActiveToolName(
  appState: Record<string, unknown> | null | undefined,
): string {
  const raw = appState?.activeTool;
  if (typeof raw === "string") return normalizeToolToken(raw);
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const type = (raw as { type?: unknown }).type;
    if (typeof type === "string") return normalizeToolToken(type);
  }
  return "";
}

export function ileWorkCanvasSelectedIds(
  appState: Record<string, unknown> | null | undefined,
): string[] {
  const raw = appState?.selectedElementIds;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  return Object.keys(raw as Record<string, unknown>).filter((id) =>
    Boolean((raw as Record<string, unknown>)[id]),
  );
}

export function ileWorkCanvasGestureBusy(
  appState:
    | {
        cursorButton?: string | null;
        isResizing?: boolean;
        isRotating?: boolean;
        draggingElement?: unknown;
        editingElement?: unknown;
      }
    | null
    | undefined,
): boolean {
  if (ileWorkCanvasPointerBusy(appState)) return true;
  return Boolean(appState?.editingElement);
}

function liveElements(scene: IleWorkCanvasScene): IleWorkCanvasElement[] {
  return scene.elements.filter((el) => el && !el.isDeleted && el.id);
}

function snapshotActiveTool(raw: unknown): unknown {
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const type = (raw as { type?: unknown }).type;
    return typeof type === "string" ? { type } : {};
  }
  return raw ?? {};
}

function snapshotPowElement(el: IleWorkCanvasElement): IleWorkCanvasElement {
  return {
    id: String(el.id || ""),
    type: String(el.type || ""),
    x: Number(el.x) || 0,
    y: Number(el.y) || 0,
    width: Number(el.width) || 0,
    height: Number(el.height) || 0,
    angle: Number(el.angle) || 0,
    strokeColor: String(el.strokeColor || ""),
    backgroundColor: String(el.backgroundColor || ""),
    fillStyle: "",
    strokeWidth: 0,
    strokeStyle: "",
    roughness: 0,
    opacity: 0,
    groupIds: [],
    frameId: null,
    roundness: null,
    seed: 0,
    version: Number(el.version) || 0,
    versionNonce: Number(el.versionNonce) || 0,
    isDeleted: Boolean(el.isDeleted),
    boundElements: null,
    updated: 0,
    link: null,
    locked: false,
    text: el.text,
    originalText: el.originalText,
    fileId: el.fileId,
    points: Array.isArray(el.points)
      ? el.points.map((pair) => (Array.isArray(pair) ? [...pair] : pair))
      : undefined,
  };
}

/**
 * PoW baseline: id/geom/text/points/colors plus selection, hover, active tool,
 * zoom, and scroll. Skips files. Copies primitives so Excalidraw in-place
 * mutation cannot collapse diffs.
 */
export function snapshotIleWorkCanvasPowScene(
  scene: IleWorkCanvasScene | null | undefined,
): IleWorkCanvasScene {
  if (!scene || typeof scene !== "object") {
    return { elements: [], appState: {}, files: {} };
  }
  const elements = Array.isArray(scene.elements) ? scene.elements : [];
  const appState = scene.appState && typeof scene.appState === "object" ? scene.appState : {};
  const selectedRaw = appState.selectedElementIds;
  const selectedElementIds =
    selectedRaw && typeof selectedRaw === "object" && !Array.isArray(selectedRaw)
      ? { ...(selectedRaw as Record<string, unknown>) }
      : {};
  const hoveredRaw = appState.hoveredElementIds;
  const hoveredElementIds =
    hoveredRaw && typeof hoveredRaw === "object" && !Array.isArray(hoveredRaw)
      ? { ...(hoveredRaw as Record<string, unknown>) }
      : {};
  return {
    elements: elements.map((el) => snapshotPowElement(el)),
    appState: {
      selectedElementIds,
      hoveredElementIds,
      activeTool: snapshotActiveTool(appState.activeTool),
      zoom: ileWorkCanvasZoomValue(appState),
      scrollX: Number(appState.scrollX) || 0,
      scrollY: Number(appState.scrollY) || 0,
    },
    files: {},
  };
}

function indexById(elements: readonly IleWorkCanvasElement[]): Map<string, IleWorkCanvasElement> {
  const map = new Map<string, IleWorkCanvasElement>();
  for (const el of elements) map.set(el.id, el);
  return map;
}

function pointsSignature(el: IleWorkCanvasElement): string {
  if (!Array.isArray(el.points) || !el.points.length) return "";
  return el.points
    .map((pair) =>
      Array.isArray(pair)
        ? pair.map((n) => (Number.isFinite(Number(n)) ? Number(n).toFixed(2) : "0")).join(",")
        : "",
    )
    .join(";");
}

function textOf(el: IleWorkCanvasElement): string {
  return String(el.originalText || el.text || "");
}

function nearlyEqual(a: number, b: number, eps: number): boolean {
  return Math.abs(a - b) <= eps;
}

function elementGeometryChanged(prev: IleWorkCanvasElement, next: IleWorkCanvasElement): boolean {
  if (!nearlyEqual(prev.x, next.x, POS_EPS)) return true;
  if (!nearlyEqual(prev.y, next.y, POS_EPS)) return true;
  if (!nearlyEqual(prev.width, next.width, POS_EPS)) return true;
  if (!nearlyEqual(prev.height, next.height, POS_EPS)) return true;
  return pointsSignature(prev) !== pointsSignature(next);
}

function elementRotated(prev: IleWorkCanvasElement, next: IleWorkCanvasElement): boolean {
  return !nearlyEqual(Number(prev.angle) || 0, Number(next.angle) || 0, ANGLE_EPS);
}

function elementDrawnAgain(prev: IleWorkCanvasElement, next: IleWorkCanvasElement): boolean {
  if (textOf(prev) !== textOf(next)) return true;
  if (String(prev.strokeColor || "") !== String(next.strokeColor || "")) return true;
  if (String(prev.backgroundColor || "") !== String(next.backgroundColor || "")) return true;
  if (String(prev.fileId || "") !== String(next.fileId || "")) return true;
  return false;
}

function liveContentEqual(prev: IleWorkCanvasScene, next: IleWorkCanvasScene): boolean {
  const a = liveElements(prev);
  const b = liveElements(next);
  if (a.length !== b.length) return false;
  const prevMap = indexById(a);
  for (const el of b) {
    const before = prevMap.get(el.id);
    if (!before) return false;
    if (before.type !== el.type) return false;
    if (elementRotated(before, el) || elementGeometryChanged(before, el) || elementDrawnAgain(before, el)) {
      return false;
    }
  }
  return true;
}

function drawActionForType(type: string): IleWorkCanvasPowAction | null {
  const key = normalizeToolToken(type);
  return ELEMENT_DRAW_ACTION[key] ?? null;
}

function eventOf(
  action: IleWorkCanvasPowAction,
  elements: readonly Pick<IleWorkCanvasElement, "id" | "type" | "text" | "originalText">[],
  extra?: Record<string, unknown>,
): IleWorkCanvasPowEvent {
  const ids = elements.map((el) => el.id).filter(Boolean);
  const types = elements.map((el) => el.type).filter(Boolean);
  const texts = elements
    .map((el) => textOf(el as IleWorkCanvasElement).replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: action,
    metadata: {
      via: "excalidraw",
      element_ids: ids,
      element_types: types,
      count: ids.length || Number(extra?.count) || 0,
      multi: ids.length > 1 || extra?.multi === true,
      ...(texts.length ? { text: texts.join("\n"), texts } : {}),
      ...extra,
    },
  };
}

function appStateIdList(
  appState: Record<string, unknown> | null | undefined,
  key: string,
): string[] {
  const raw = appState?.[key];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  return Object.keys(raw as Record<string, unknown>).filter((id) =>
    Boolean((raw as Record<string, unknown>)[id]),
  );
}

function classifyViewportInteractions(
  prev: IleWorkCanvasScene,
  next: IleWorkCanvasScene,
): IleWorkCanvasPowEvent[] {
  const events: IleWorkCanvasPowEvent[] = [];
  const prevZoom = ileWorkCanvasZoomValue(prev.appState);
  const nextZoom = ileWorkCanvasZoomValue(next.appState);
  const prevX = Number(prev.appState?.scrollX) || 0;
  const prevY = Number(prev.appState?.scrollY) || 0;
  const nextX = Number(next.appState?.scrollX) || 0;
  const nextY = Number(next.appState?.scrollY) || 0;
  const zoomed = !nearlyEqual(prevZoom, nextZoom, ZOOM_EPS);
  const panned = !nearlyEqual(prevX, nextX, POS_EPS) || !nearlyEqual(prevY, nextY, POS_EPS);

  if (zoomed) {
    events.push(
      eventOf("zoom", [], {
        zoom: nextZoom,
        previous_zoom: prevZoom,
        scrollX: nextX,
        scrollY: nextY,
        prompt: nextZoom.toFixed(2),
        count: 0,
      }),
    );
  } else if (panned) {
    events.push(
      eventOf("pan", [], {
        scrollX: nextX,
        scrollY: nextY,
        dx: nextX - prevX,
        dy: nextY - prevY,
        prompt: `${Math.round(nextX)},${Math.round(nextY)}`,
        count: 0,
      }),
    );
  }

  const prevHover = appStateIdList(prev.appState, "hoveredElementIds");
  const nextHover = appStateIdList(next.appState, "hoveredElementIds");
  if (prevHover.slice().sort().join(",") !== nextHover.slice().sort().join(",")) {
    const nextMap = indexById(liveElements(next));
    const hoveredEls = nextHover
      .map((id) => nextMap.get(id))
      .filter((el): el is IleWorkCanvasElement => Boolean(el));
    events.push(
      eventOf("hover", hoveredEls, {
        hovered_ids: nextHover,
        element_ids: nextHover,
        count: nextHover.length,
        prompt: nextHover.join(",") || "none",
      }),
    );
  }
  return events;
}

const RETIRED_ILE_WORK_TOOLS = new Set(["notebook", "grokipedia", "dantes"]);

export function isRetiredIleWorkToolName(name: string | null | undefined): boolean {
  return RETIRED_ILE_WORK_TOOLS.has(normalizeToolToken(name));
}

export function mapExcalidrawToolToIlePow(input: {
  activeTool?: string | null;
  elementType?: string | null;
  action?: string | null;
}): { toolName: "canvas"; toolAction: string } | null {
  const mapped = mapExcalidrawToolToCanvasPow(input);
  if (!mapped) return null;
  return { toolName: "canvas", toolAction: mapped.toolAction };
}

/**
 * Map Excalidraw's active tool / element kind / explicit action onto the
 * shared canvas PoW vocabulary. Retired TAP Learning tools never emit.
 */
export function mapExcalidrawToolToCanvasPow(input: {
  activeTool?: string | null;
  elementType?: string | null;
  action?: string | null;
}): IleWorkCanvasPowEvent | null {
  const toolRaw = normalizeToolToken(input.activeTool);
  const elementRaw = normalizeToolToken(input.elementType);
  const actionRaw = normalizeToolToken(input.action);
  if (
    isRetiredIleWorkToolName(toolRaw) ||
    isRetiredIleWorkToolName(elementRaw) ||
    isRetiredIleWorkToolName(actionRaw)
  ) {
    return null;
  }
  if (actionRaw && POW_ACTION_SET.has(actionRaw)) {
    return {
      toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
      toolAction: actionRaw as IleWorkCanvasPowAction,
      metadata: { via: "excalidraw" },
    };
  }
  const draw =
    drawActionForType(toolRaw) ||
    drawActionForType(elementRaw) ||
    ((ILE_EXCALIDRAW_POW_TOOLS as readonly string[]).includes(toolRaw)
      ? drawActionForType(toolRaw)
      : null);
  if (!draw) return null;
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: draw,
    metadata: { via: "excalidraw" },
  };
}

export function classifyIleWorkCanvasSceneDiff(
  prevScene: IleWorkCanvasScene | null | undefined,
  nextScene: IleWorkCanvasScene | null | undefined,
): IleWorkCanvasPowEvent[] {
  const next = snapshotIleWorkCanvasPowScene(nextScene);
  if (isRetiredIleWorkToolName(ileWorkCanvasActiveToolName(next.appState))) return [];
  if (!prevScene) {
    const created = liveElements(next);
    if (!created.length) return [];
    return eventsForCreated(created);
  }
  const prev = snapshotIleWorkCanvasPowScene(prevScene);
  if (isRetiredIleWorkToolName(ileWorkCanvasActiveToolName(prev.appState))) return [];

  const prevLive = liveElements(prev);
  const nextLive = liveElements(next);
  const prevMap = indexById(prevLive);
  const nextMap = indexById(nextLive);
  const events: IleWorkCanvasPowEvent[] = [];

  const created = nextLive.filter((el) => !prevMap.has(el.id));
  const deleted = prevLive.filter((el) => !nextMap.has(el.id));
  const shared = nextLive.filter((el) => prevMap.has(el.id));

  const prevSelected = ileWorkCanvasSelectedIds(prev.appState);
  const nextSelected = ileWorkCanvasSelectedIds(next.appState);
  const prevSelectKey = [...prevSelected].sort().join(",");
  const nextSelectKey = [...nextSelected].sort().join(",");
  const selectionBecameMulti =
    nextSelected.length >= 2 && nextSelectKey !== prevSelectKey;

  const contentUnchanged = liveContentEqual(prev, next);
  const viewport = classifyViewportInteractions(prev, next);
  if (contentUnchanged && !selectionBecameMulti) {
    return viewport;
  }
  if (contentUnchanged && selectionBecameMulti) {
    const selectedEls = nextSelected
      .map((id) => nextMap.get(id))
      .filter((el): el is IleWorkCanvasElement => Boolean(el));
    events.push(
      eventOf("multi_select", selectedEls, {
        count: nextSelected.length,
        selected_ids: nextSelected,
      }),
    );
    return events.concat(viewport);
  }

  if (created.length) events.push(...eventsForCreated(created));

  if (deleted.length) {
    const tool = ileWorkCanvasActiveToolName(next.appState) || ileWorkCanvasActiveToolName(prev.appState);
    const action: IleWorkCanvasPowAction = tool === "eraser" ? "erase" : "delete";
    events.push(
      eventOf(action, deleted, {
        count: deleted.length,
        multi: deleted.length > 1,
      }),
    );
  }

  const rotated: IleWorkCanvasElement[] = [];
  const moved: IleWorkCanvasElement[] = [];
  const redrawnByType = new Map<IleWorkCanvasPowAction, IleWorkCanvasElement[]>();
  for (const el of shared) {
    const before = prevMap.get(el.id);
    if (!before) continue;
    if (elementRotated(before, el)) {
      rotated.push(el);
      continue;
    }
    if (elementGeometryChanged(before, el)) {
      moved.push(el);
      continue;
    }
    if (elementDrawnAgain(before, el)) {
      const action = drawActionForType(el.type);
      if (!action) continue;
      const list = redrawnByType.get(action) ?? [];
      list.push(el);
      redrawnByType.set(action, list);
    }
  }

  if (rotated.length) {
    events.push(eventOf("rotate", rotated, { count: rotated.length, multi: rotated.length > 1 }));
  }
  if (moved.length) {
    events.push(eventOf("move", moved, { count: moved.length, multi: moved.length > 1 }));
  }
  for (const [action, els] of redrawnByType) {
    events.push(eventOf(action, els, { count: els.length, multi: els.length > 1 }));
  }

  if (selectionBecameMulti) {
    const selectedEls = nextSelected
      .map((id) => nextMap.get(id))
      .filter((el): el is IleWorkCanvasElement => Boolean(el));
    events.push(
      eventOf("multi_select", selectedEls, {
        count: nextSelected.length,
        selected_ids: nextSelected,
        subsequent_op: Boolean(rotated.length || moved.length || deleted.length || created.length),
      }),
    );
  } else if (
    nextSelected.length >= 2 &&
    (rotated.length > 1 || moved.length > 1 || deleted.length > 1)
  ) {
    for (const event of events) {
      if (event.toolAction === "multi_select") continue;
      event.metadata.multi = true;
      event.metadata.selected_ids = nextSelected;
    }
  }

  return events.concat(viewport);
}

function eventsForCreated(created: IleWorkCanvasElement[]): IleWorkCanvasPowEvent[] {
  const byAction = new Map<IleWorkCanvasPowAction, IleWorkCanvasElement[]>();
  for (const el of created) {
    const action = drawActionForType(el.type);
    if (!action || action === "erase") continue;
    const list = byAction.get(action) ?? [];
    list.push(el);
    byAction.set(action, list);
  }
  const events: IleWorkCanvasPowEvent[] = [];
  for (const [action, els] of byAction) {
    events.push(eventOf(action, els, { count: els.length, multi: els.length > 1 }));
  }
  return events;
}

export function buildIleWorkCanvasAskPowEvent(
  kind: IleWorkCanvasAskPowKind,
  input: {
    prompt?: string | null;
    selectedElements?: readonly IleWorkCanvasElement[] | null;
    selectedIds?: readonly string[] | null;
  } = {},
): IleWorkCanvasPowEvent | null {
  if (kind !== "expand_more" && kind !== "board_prompt") return null;
  const selected = [...(input.selectedElements ?? [])];
  const ids =
    input.selectedIds?.length
      ? [...input.selectedIds]
      : selected.map((el) => el.id).filter(Boolean);
  const prompt = canvasPowPromptText(input.prompt);
  if (kind === "expand_more" && !ids.length && !prompt) return null;
  if (kind === "board_prompt" && !prompt) return null;
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: kind,
    metadata: {
      via: "excalidraw",
      prompt,
      element_ids: ids,
      element_types: selected.map((el) => el.type).filter(Boolean),
      count: ids.length,
      multi: ids.length > 1,
    },
  };
}

/**
 * One canvas command click. `tool_action` and `metadata.command_id` are the
 * command id (`check`, not a free-text `expand_more`).
 */
/** One finished dictate. `metadata.prompt` is the transcript on the board. */
export function buildIleWorkCanvasDictatePowEvent(input: {
  text?: string | null;
  elementId?: string | null;
}): IleWorkCanvasPowEvent | null {
  const prompt = canvasPowPromptText(input.text);
  if (!prompt) return null;
  const ids = input.elementId ? [input.elementId] : [];
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: ILE_WORK_CANVAS_DICTATE_ACTION,
    metadata: {
      via: "excalidraw",
      prompt,
      element_ids: ids,
      element_types: ids.length ? ["text"] : [],
      count: ids.length,
      multi: false,
    },
  };
}

export function buildIleWorkCanvasCommandPowEvent(
  commandId: string,
  input: {
    prompt?: string | null;
    selectedElements?: readonly IleWorkCanvasElement[] | null;
    selectedIds?: readonly string[] | null;
  } = {},
): IleWorkCanvasPowEvent | null {
  const id = String(commandId || "").trim();
  if (!COMMAND_POW_ID_SET.has(id)) return null;
  const selected = [...(input.selectedElements ?? [])];
  const ids = input.selectedIds?.length
    ? [...input.selectedIds]
    : selected.map((el) => el.id).filter(Boolean);
  const prompt = canvasPowPromptText(input.prompt);
  if (!ids.length && !prompt) return null;
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: id as IleWorkCanvasPowAction,
    metadata: {
      via: "excalidraw",
      command_id: id,
      prompt,
      element_ids: ids,
      element_types: selected.map((el) => el.type).filter(Boolean),
      count: ids.length,
      multi: ids.length > 1,
    },
  };
}

export function buildIleWorkCanvasPastePowEvent(input: {
  contentTypes?: readonly string[];
  textLength?: number | null;
  fileCount?: number;
  hasImage?: boolean;
}): IleWorkCanvasPowEvent {
  const contentTypes = Array.from(
    new Set(
      (input.contentTypes ?? [])
        .map((type) => String(type || "").trim().toLowerCase())
        .filter(Boolean),
    ),
  );
  const textLength =
    typeof input.textLength === "number" && Number.isFinite(input.textLength)
      ? Math.max(0, Math.trunc(input.textLength))
      : null;
  const fileCount =
    typeof input.fileCount === "number" && Number.isFinite(input.fileCount)
      ? Math.max(0, Math.trunc(input.fileCount))
      : 0;
  const hasImage =
    Boolean(input.hasImage) || contentTypes.some((type) => type.startsWith("image/"));
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: "paste",
    metadata: {
      via: "clipboard",
      content_types: contentTypes,
      text_length: textLength,
      file_count: fileCount,
      has_image: hasImage,
      count: 1,
      multi: false,
    },
  };
}

export function buildIleWorkCanvasHistoryPowEvent(
  action: "undo" | "redo",
  via: "keyboard" | "toolbar" = "keyboard",
): IleWorkCanvasPowEvent {
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: action,
    metadata: {
      via,
      count: 1,
      multi: false,
    },
  };
}

export function buildIleWorkCanvasKeystrokeCadencePowEvent(
  burst: KeystrokeCadenceBurst,
): IleWorkCanvasPowEvent {
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: "keystroke_cadence",
    metadata: {
      via: "keyboard",
      count: burst.count,
      duration_ms: burst.duration_ms,
      min_iki_ms: burst.min_iki_ms,
      median_iki_ms: burst.median_iki_ms,
      max_iki_ms: burst.max_iki_ms,
      backspace_count: burst.backspace_count,
      target_kind: burst.target_kind,
      started_at_ms: burst.started_at_ms,
      ended_at_ms: burst.ended_at_ms,
    },
  };
}

export function buildIleWorkCanvasAttentionPowEvent(
  input:
    | { kind: "window_focus" }
    | { kind: "window_blur" }
    | { kind: "visibility_change"; visibilityState: "visible" | "hidden" },
): IleWorkCanvasPowEvent {
  if (input.kind === "visibility_change") {
    return {
      toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
      toolAction: "visibility_change",
      metadata: {
        via: "document",
        visibility_state: input.visibilityState,
        hidden: input.visibilityState === "hidden",
        count: 1,
        multi: false,
      },
    };
  }
  const focused = input.kind === "window_focus";
  return {
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction: input.kind,
    metadata: {
      via: "window",
      focused,
      count: 1,
      multi: false,
    },
  };
}

export function buildIleWorkCanvasActionUploadItem(
  sessionId: string,
  event: {
    toolName?: string | null;
    toolAction?: string | null;
    metadata?: Record<string, unknown> | null;
  },
  timestampMs = Date.now(),
): IleProofOfWorkUploadItem | null {
  const toolName = normalizeToolToken(event.toolName) || ILE_WORK_CANVAS_POW_TOOL_NAME;
  const toolAction = normalizeToolToken(event.toolAction);
  if (
    isRetiredIleWorkToolName(toolName) ||
    isRetiredIleWorkToolName(toolAction) ||
    isRetiredIleWorkToolName(String(event.metadata?.tool || ""))
  ) {
    return null;
  }
  if (!toolAction || !POW_ACTION_SET.has(toolAction)) return null;
  const metadata: Record<string, unknown> = {
    via: "excalidraw",
    pow_model: DIGITAL_CANVAS_POW_MODEL_ID,
    ...(event.metadata ?? {}),
  };
  if (COMMAND_POW_ID_SET.has(toolAction) && typeof metadata.command_id !== "string") {
    metadata.command_id = toolAction;
  }
  const prompt = typeof metadata.prompt === "string" ? metadata.prompt : undefined;
  const commandId = typeof metadata.command_id === "string" ? metadata.command_id : undefined;
  const elementIds = Array.isArray(metadata.element_ids) ? metadata.element_ids : undefined;
  const written =
    typeof metadata.text === "string"
      ? metadata.text
      : typeof metadata.prompt === "string"
        ? metadata.prompt
        : undefined;
  return {
    kind: "tool",
    mimeType: "application/json",
    fileName: `ile-canvas-${toolAction}-${timestampMs}.json`,
    payload: JSON.stringify({
      session_id: sessionId,
      pow_model: metadata.pow_model,
      tool: ILE_WORK_CANVAS_POW_TOOL_NAME,
      action: toolAction,
      timestamp_ms: timestampMs,
      ...(written !== undefined ? { payload: written, text: written } : {}),
      ...(prompt !== undefined ? { prompt } : {}),
      ...(commandId !== undefined ? { command_id: commandId } : {}),
      ...(elementIds !== undefined ? { element_ids: elementIds } : {}),
      metadata,
    }),
    timestampMs,
    toolName: ILE_WORK_CANVAS_POW_TOOL_NAME,
    toolAction,
    metadata,
  };
}

/** Sidebar open/close is not Work-canvas density. Retired tools never upload. */
export function shouldLogIleSidebarToolSwitch(toolName: string | null | undefined): boolean {
  const name = normalizeToolToken(toolName);
  if (!name) return false;
  if (name === ILE_WORK_CANVAS_POW_TOOL_NAME) return false;
  if (isRetiredIleWorkToolName(name)) return false;
  return true;
}

export function ileWorkCanvasElementContentFingerprint(
  scene: IleWorkCanvasScene | null | undefined,
): string {
  const live = liveElements(snapshotIleWorkCanvasPowScene(scene));
  if (!live.length) return "";
  try {
    return JSON.stringify(
      live.map((el) => [
        el.id,
        el.type,
        el.x,
        el.y,
        el.width,
        el.height,
        el.angle,
        el.isDeleted,
        textOf(el),
        pointsSignature(el),
        el.fileId || "",
      ]),
    );
  } catch {
    return "";
  }
}

type CollectorObserveOpts = {
  gestureBusy?: boolean;
};

/** Bare `elements: []` while the board already has work — Excalidraw mount, not a learner wipe. */
function isIleWorkCanvasMountEmptyWipe(
  baseline: IleWorkCanvasScene | null | undefined,
  incoming: IleWorkCanvasScene,
): boolean {
  if (!ileWorkCanvasHasLiveElements(baseline)) return false;
  if (ileWorkCanvasHasLiveElements(incoming)) return false;
  return incoming.elements.length === 0;
}

/**
 * Collapses a pointer-drag / in-progress text edit into one emit.
 * Hosts call `syncWithoutEmit` for XAI/remote applies so those are not learner work.
 */
export class IleWorkCanvasPowCollector {
  private baseline: IleWorkCanvasScene | null = null;
  private latest: IleWorkCanvasScene | null = null;
  private gestureBusy = false;
  reset(scene?: IleWorkCanvasScene | null) {
    const next = scene ? snapshotIleWorkCanvasPowScene(scene) : null;
    this.baseline = next;
    this.latest = next;
    this.gestureBusy = false;
  }

  syncWithoutEmit(scene: IleWorkCanvasScene | null | undefined) {
    const next = snapshotIleWorkCanvasPowScene(scene);
    this.baseline = next;
    this.latest = next;
  }

  observeScene(
    scene: IleWorkCanvasScene | null | undefined,
    opts?: CollectorObserveOpts,
  ): IleWorkCanvasPowEvent[] {
    const incoming =
      scene && typeof scene === "object"
        ? scene
        : ({ elements: [], appState: {}, files: {} } satisfies IleWorkCanvasScene);
    // Excalidraw fires a bare empty scene on mount. That is not last-element
    // delete/erase, which leave isDeleted remnants the classifier must emit.
    if (isIleWorkCanvasMountEmptyWipe(this.baseline, incoming)) {
      return [];
    }
    const busy = Boolean(opts?.gestureBusy);
    if (busy) {
      this.gestureBusy = true;
      return [];
    }
    const next = snapshotIleWorkCanvasPowScene(incoming);
    this.latest = next;
    const events = classifyIleWorkCanvasSceneDiff(this.baseline, next);
    this.baseline = next;
    this.gestureBusy = false;
    return events;
  }

  markGestureBusy(busy: boolean): IleWorkCanvasPowEvent[] {
    if (this.gestureBusy && !busy) {
      this.gestureBusy = false;
      if (!this.latest) return [];
      const events = classifyIleWorkCanvasSceneDiff(this.baseline, this.latest);
      this.baseline = this.latest;
      return events;
    }
    this.gestureBusy = busy;
    return [];
  }

  expandMore(input: {
    prompt?: string | null;
    selectedElements?: readonly IleWorkCanvasElement[] | null;
    selectedIds?: readonly string[] | null;
  }): IleWorkCanvasPowEvent[] {
    const event = buildIleWorkCanvasAskPowEvent("expand_more", input);
    return event ? [event] : [];
  }

  boardPrompt(input: {
    prompt?: string | null;
    selectedElements?: readonly IleWorkCanvasElement[] | null;
  }): IleWorkCanvasPowEvent[] {
    const event = buildIleWorkCanvasAskPowEvent("board_prompt", input);
    return event ? [event] : [];
  }

  dictate(input: { text?: string | null; elementId?: string | null }): IleWorkCanvasPowEvent[] {
    const event = buildIleWorkCanvasDictatePowEvent(input);
    return event ? [event] : [];
  }

  command(
    commandId: string,
    input: {
      prompt?: string | null;
      selectedElements?: readonly IleWorkCanvasElement[] | null;
      selectedIds?: readonly string[] | null;
    } = {},
  ): IleWorkCanvasPowEvent[] {
    const event = buildIleWorkCanvasCommandPowEvent(commandId, input);
    return event ? [event] : [];
  }
}
