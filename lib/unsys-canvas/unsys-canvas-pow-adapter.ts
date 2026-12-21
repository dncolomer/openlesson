/**
 * Host-only mapper: package raw events → in-repo proof-of-work actions.
 * Classification stays in IleWorkCanvasPowCollector. The package never sees PoW.
 */
import type { UnsysCanvasEvent } from "unsys-canvas/core";
import {
  emptyIleWorkCanvasScene,
  serializeIleWorkCanvasScene,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";
import {
  buildIleWorkCanvasHistoryPowEvent,
  IleWorkCanvasPowCollector,
  snapshotIleWorkCanvasPowScene,
  type IleWorkCanvasPowEvent,
} from "@/lib/work-canvas/work-canvas-pow";

const SCENE_EVENT_TYPES = new Set<UnsysCanvasEvent["type"]>([
  "element:added",
  "element:updated",
  "element:deleted",
  "element:moved",
  "element:resized",
  "text:edited",
  "selection:changed",
  "tool:changed",
  "viewport:changed",
  // 0.5.0: position-only updates are a `stroke` event, not `element:moved`.
  "stroke",
]);

const DISCRETE_SKIP_SCENE = new Set<UnsysCanvasEvent["type"]>([
  "command:run",
  "prompt:submit",
  "dictate:text",
  "undo",
  "redo",
]);

const HISTORY_SCENE_SUPPRESS_MS = 600;
const HISTORY_DEDUPE_MS = 120;

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function asElement(value: unknown, fallbackId?: string, fallbackType?: string): IleWorkCanvasElement {
  const rec = asRecord(value);
  const id = String(rec.id || fallbackId || "").trim();
  const type = String(rec.type || fallbackType || "rectangle").trim() || "rectangle";
  return {
    ...(rec as unknown as IleWorkCanvasElement),
    id,
    type,
  };
}

function patchElement(
  elements: IleWorkCanvasElement[],
  id: string,
  patch: Partial<IleWorkCanvasElement>,
): IleWorkCanvasElement[] {
  let found = false;
  const next = elements.map((el) => {
    if (el.id !== id) return el;
    found = true;
    return { ...el, ...patch, id: el.id };
  });
  if (!found && id) next.push(asElement({ ...patch, id }));
  return next;
}

function changedToPatch(changed: unknown): Partial<IleWorkCanvasElement> {
  const rec = asRecord(changed);
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rec)) {
    const pair = asRecord(value);
    if ("to" in pair) patch[key] = pair.to;
  }
  return patch as Partial<IleWorkCanvasElement>;
}

export function applyUnsysCanvasEventToScene(
  scene: IleWorkCanvasScene,
  event: UnsysCanvasEvent,
): IleWorkCanvasScene {
  const current = serializeIleWorkCanvasScene(scene);
  const payload = asRecord(event.payload);
  const id = String(payload.id || "").trim();
  switch (event.type) {
    case "element:added": {
      const el = asElement(payload.element ?? payload, id, String(payload.type || ""));
      if (!el.id) return current;
      return {
        ...current,
        elements: [...current.elements.filter((item) => item.id !== el.id), el],
      };
    }
    case "element:deleted": {
      if (!id) return current;
      const existing = current.elements.some((el) => el.id === id);
      if (existing) {
        return {
          ...current,
          elements: current.elements.map((el) =>
            el.id === id ? { ...el, isDeleted: true } : el,
          ),
        };
      }
      const el = asElement(payload.element ?? payload, id, String(payload.type || ""));
      return { ...current, elements: [...current.elements, { ...el, isDeleted: true }] };
    }
    case "element:moved":
    case "stroke": {
      const to = asRecord(payload.to);
      if (!id || id === "pointer") return current;
      return {
        ...current,
        elements: patchElement(current.elements, id, {
          x: Number(to.x) || 0,
          y: Number(to.y) || 0,
        }),
      };
    }
    case "element:resized": {
      const to = asRecord(payload.to);
      if (!id) return current;
      return {
        ...current,
        elements: patchElement(current.elements, id, {
          width: Number(to.width) || 0,
          height: Number(to.height) || 0,
        }),
      };
    }
    case "element:updated": {
      if (!id) return current;
      return {
        ...current,
        elements: patchElement(current.elements, id, changedToPatch(payload.changed)),
      };
    }
    case "text:edited": {
      if (!id) return current;
      const text = payload.to == null ? "" : String(payload.to);
      return {
        ...current,
        elements: patchElement(current.elements, id, {
          text,
          originalText: text,
          type: "text",
        }),
      };
    }
    case "selection:changed": {
      const ids = Array.isArray(payload.to) ? payload.to.map((item) => String(item)) : [];
      return {
        ...current,
        appState: {
          ...current.appState,
          selectedElementIds: Object.fromEntries(ids.filter(Boolean).map((key) => [key, true])),
        },
      };
    }
    case "tool:changed": {
      const tool = payload.to;
      return {
        ...current,
        appState: {
          ...current.appState,
          activeTool: typeof tool === "string" ? { type: tool } : tool,
        },
      };
    }
    case "viewport:changed": {
      const to = asRecord(payload.to);
      const zoom = Number(to.zoom);
      return {
        ...current,
        appState: {
          ...current.appState,
          zoom: { value: Number.isFinite(zoom) && zoom > 0 ? zoom : 1 },
          scrollX: Number(to.scrollX) || 0,
          scrollY: Number(to.scrollY) || 0,
        },
      };
    }
    default:
      return current;
  }
}

function commandIdFromPayload(payload: Record<string, unknown>): string {
  return String(payload.id ?? payload.command_id ?? payload.commandId ?? "").trim();
}

function promptKindFromPayload(payload: Record<string, unknown>): "expand_more" | "board_prompt" {
  const kind = String(payload.kind ?? payload.askKind ?? "").trim();
  if (kind === "expand_more") return "expand_more";
  return "board_prompt";
}

function selectedFromPayload(payload: Record<string, unknown>): {
  selectedElements?: IleWorkCanvasElement[];
  selectedIds?: string[];
} {
  const args = asRecord(payload.args);
  const source = Object.keys(args).length ? args : payload;
  const rawEls = source.selectedElements ?? source.selected_elements;
  const selectedElements = Array.isArray(rawEls)
    ? rawEls.map((el) => asElement(el)).filter((el) => el.id)
    : undefined;
  const rawIds = source.selectedIds ?? source.selected_ids ?? source.element_ids;
  const selectedIds = Array.isArray(rawIds)
    ? rawIds.map((id) => String(id || "").trim()).filter(Boolean)
    : undefined;
  return { selectedElements, selectedIds };
}

/**
 * Package events the old in-repo collector emitted that this feed does not.
 * The adapter cannot invent them.
 */
export const UNSYS_CANVAS_POW_EVENT_GAPS = [
  "hover — package has no hovered-element event",
  "keystroke_cadence — host keyboard listener, not in the package feed",
  "paste — host clipboard listener, not in the package feed",
  "window_focus / window_blur / visibility_change — host window listeners",
  "rotate — only if angle arrives as element:updated; no dedicated rotate event",
  "erase vs delete — package always emits element:deleted; eraser tool is used when tool:changed said eraser",
  "laser:gesture — 0.8.0 removed the pointer/laser tool; leftover feed rows still map to commands",
] as const;

export function unsysCanvasHistoryFromKeyboardEvent(event: {
  key?: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}): "undo" | "redo" | null {
  const key = String(event.key || "").toLowerCase();
  const mod = Boolean(event.metaKey || event.ctrlKey);
  if (!mod || event.altKey) return null;
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (event.ctrlKey && !event.metaKey && !event.shiftKey && key === "y") return "redo";
  return null;
}

export class UnsysCanvasPowAdapter {
  private readonly collector = new IleWorkCanvasPowCollector();
  private scene: IleWorkCanvasScene = emptyIleWorkCanvasScene();
  private suppressSceneUntil = 0;
  private lastHistoryAt = 0;
  private lastHistoryAction: "undo" | "redo" | null = null;

  reset(scene?: IleWorkCanvasScene | null) {
    const next = snapshotIleWorkCanvasPowScene(scene ?? emptyIleWorkCanvasScene());
    this.scene = next;
    this.collector.reset(next);
    this.suppressSceneUntil = 0;
    this.lastHistoryAt = 0;
    this.lastHistoryAction = null;
  }

  syncWithoutEmit(scene?: IleWorkCanvasScene | null) {
    const next = snapshotIleWorkCanvasPowScene(scene ?? this.scene);
    this.scene = next;
    this.collector.syncWithoutEmit(next);
  }

  ingest(
    events: readonly UnsysCanvasEvent[] | null | undefined,
    liveScene?: IleWorkCanvasScene | null,
  ): IleWorkCanvasPowEvent[] {
    const batch = Array.isArray(events) ? events : [];
    if (!batch.length) {
      if (liveScene) this.syncWithoutEmit(liveScene);
      return [];
    }

    const sceneEvents = batch.filter((event) => SCENE_EVENT_TYPES.has(event.type));
    const historyInBatch = batch.some((event) => event.type === "undo" || event.type === "redo");
    if (historyInBatch) this.armHistorySceneSuppress();
    const skipSceneClassify =
      batch.some((event) => DISCRETE_SKIP_SCENE.has(event.type)) ||
      Date.now() < this.suppressSceneUntil;

    let next = this.scene;
    if (liveScene) {
      next = serializeIleWorkCanvasScene(liveScene);
    } else {
      for (const event of sceneEvents) {
        next = applyUnsysCanvasEventToScene(next, event);
      }
    }

    const out: IleWorkCanvasPowEvent[] = [];
    if (skipSceneClassify) {
      this.collector.syncWithoutEmit(next);
    } else if (sceneEvents.length) {
      out.push(...this.collector.observeScene(next));
    } else if (liveScene) {
      this.collector.syncWithoutEmit(next);
    }
    this.scene = next;

    for (const event of batch) {
      out.push(...this.mapDiscrete(event));
    }
    return out;
  }

  private mapDiscrete(event: UnsysCanvasEvent): IleWorkCanvasPowEvent[] {
    const payload = asRecord(event.payload);
    const selected = selectedFromPayload(payload);
    if (event.type === "command:run") {
      const id = commandIdFromPayload(payload);
      if (!id) return [];
      return this.collector.command(id, {
        prompt: payload.prompt == null ? undefined : String(payload.prompt),
        ...selected,
      });
    }
    if (event.type === "prompt:submit") {
      const text = String(payload.text ?? payload.prompt ?? "").trim();
      const kind = promptKindFromPayload(payload);
      if (kind === "expand_more") {
        return this.collector.expandMore({ prompt: text, ...selected });
      }
      return this.collector.boardPrompt({ prompt: text, ...selected });
    }
    if (event.type === "dictate:text") {
      return this.collector.dictate({
        text: String(payload.text ?? payload.prompt ?? ""),
        elementId: payload.elementId == null ? undefined : String(payload.elementId),
      });
    }
    if (event.type === "undo" || event.type === "redo") {
      const via = String(payload.via || "keyboard") === "toolbar" ? "toolbar" : "keyboard";
      return this.emitHistory(event.type, via);
    }
    if ((event.type as string) === "laser:gesture") {
      const command = commandIdFromPayload(payload);
      if (!command) return [];
      return this.collector.command(command, {
        prompt: payload.prompt == null ? undefined : String(payload.prompt),
        ...selected,
      });
    }
    if (event.type === "fragment:extract") {
      // unsys-canvas 0.3.0: a reply piece copied out, highlighted text dragged
      // out, or a LaTeX term pulled out. pow-v1 has no fragment action, so
      // forwarding it would send a row the embeddings host rejects (same as
      // Pretty). The new element itself still arrives as normal drawing via
      // the scene diff. Map it when the next catalog version adds the action.
      return [];
    }
    if (
      event.type === "bookmark:save" ||
      event.type === "bookmark:jump" ||
      event.type === "session:start" ||
      event.type === "session:end" ||
      event.type === "idle" ||
      event.type === "prompt:reply" ||
      event.type === "prompt:reply-disposition" ||
      event.type === "command:complete" ||
      event.type === "dictate:start" ||
      event.type === "dictate:stop" ||
      event.type === "latex:render"
    ) {
      // Capture, dictation chrome, and 0.8.0 overlay/command-complete feed.
      // pow-v1 has no matching actions; scene diffs still classify drawing.
      return [];
    }
    return [];
  }

  /** Host capture-phase Ctrl/Cmd+Z (and Ctrl+Y) — same as the retired in-repo board. */
  noteHistory(action: "undo" | "redo", via: "keyboard" | "toolbar" = "keyboard"): IleWorkCanvasPowEvent[] {
    this.armHistorySceneSuppress();
    return this.emitHistory(action, via);
  }

  private armHistorySceneSuppress() {
    this.suppressSceneUntil = Date.now() + HISTORY_SCENE_SUPPRESS_MS;
  }

  private emitHistory(
    action: "undo" | "redo",
    via: "keyboard" | "toolbar",
  ): IleWorkCanvasPowEvent[] {
    const now = Date.now();
    if (
      this.lastHistoryAction === action &&
      now - this.lastHistoryAt < HISTORY_DEDUPE_MS
    ) {
      return [];
    }
    this.lastHistoryAction = action;
    this.lastHistoryAt = now;
    return [buildIleWorkCanvasHistoryPowEvent(action, via)];
  }
}

export function unsysCanvasPowActionKinds(events: readonly IleWorkCanvasPowEvent[]): string[] {
  return events.map((event) => event.toolAction);
}
