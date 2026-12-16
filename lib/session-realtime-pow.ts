import {
  hashIlePowContent,
  ILE_EVIDENCE_THRESHOLDS,
  type IleBufferedToolEvent,
  type IleProofOfWorkUploadItem,
} from "@/lib/session-pow-item";
import {
  isRetiredIleWorkToolName,
  mapExcalidrawToolToIlePow,
} from "@/lib/work-canvas/work-canvas";
import {
  buildIleWorkCanvasActionUploadItem,
  mapExcalidrawToolToCanvasPow,
} from "@/lib/work-canvas/work-canvas-pow";

export { buildIleWorkCanvasActionUploadItem, mapExcalidrawToolToCanvasPow };

export { ILE_EVIDENCE_THRESHOLDS, hashIlePowContent };

/** Debounce canvas snapshot uploads so rapid edits do not flood the PoW API. */
export const ILE_POW_DEBOUNCE_MS = 4_000;

export function buildIleToolEventUploadItem(
  sessionId: string,
  event: IleBufferedToolEvent,
): IleProofOfWorkUploadItem {
  return {
    kind: "tool",
    mimeType: "application/json",
    fileName: `ile-tool-${event.toolName}-${event.action}-${event.timestampMs}.json`,
    payload: JSON.stringify({
      session_id: sessionId,
      tool: event.toolName,
      action: event.action,
      timestamp_ms: event.timestampMs,
      metadata: event.metadata,
    }),
    timestampMs: event.timestampMs,
    toolName: event.toolName,
    toolAction: event.action,
    metadata: event.metadata,
  };
}

export function buildIleCanvasUploadItem(sessionId: string, data: string, timestampMs = Date.now()) {
  return {
    kind: "tool" as const,
    mimeType: "application/json",
    fileName: `ile-canvas-${timestampMs}.json`,
    payload: JSON.stringify({
      session_id: sessionId,
      data,
      timestamp_ms: timestampMs,
    }),
    timestampMs,
    toolName: "canvas",
    toolAction: "canvas_draw",
    metadata: { bytes: data.length, via: "excalidraw" },
  } satisfies IleProofOfWorkUploadItem;
}

/** PoW for a classified Work-canvas action (draw_text, move, expand_more, …). */
export function buildIleExcalidrawToolUploadItem(
  sessionId: string,
  input: {
    activeTool?: string | null;
    elementType?: string | null;
    action?: string | null;
    timestampMs?: number;
    metadata?: Record<string, unknown>;
  },
): IleProofOfWorkUploadItem | null {
  if (isRetiredIleWorkToolName(input.activeTool) || isRetiredIleWorkToolName(input.elementType)) {
    return null;
  }
  const mapped = mapExcalidrawToolToCanvasPow(input) ?? mapExcalidrawToolToIlePow(input);
  if (!mapped) return null;
  return buildIleWorkCanvasActionUploadItem(
    sessionId,
    {
      toolName: mapped.toolName,
      toolAction: mapped.toolAction,
      metadata: input.metadata ?? {},
    },
    input.timestampMs,
  );
}

export function meetsCanvasUploadThreshold(length: number, force = false) {
  const min = force ? 20 : ILE_EVIDENCE_THRESHOLDS.canvasMinChars;
  return length >= min;
}
