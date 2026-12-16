/**
 * Turn an optional professor canvas solve into Path raw for host
 * POST /v1/problems. If the professor skipped the canvas, callers omit raw
 * so the host generates a reference.
 *
 * Prefer a live TAP action stream recorded while solving. A scene-only
 * canvas_document snapshot remains valid when no actions were captured.
 */

import {
  recoverFlowEmbeddingRaw,
  type FlowEmbeddingRaw,
  type FlowGenModelRaw,
} from "@/lib/flow-embedding";
import { toCatalogRows, type CatalogPowRow } from "@/lib/pow-catalog";
import {
  buildCanvasMermaidDocumentUploadItem,
} from "@/lib/work-canvas/flow-canvas-capture";
import { flowOpeningCanvasHasContent } from "@/lib/work-canvas/flow-opening-canvas";
import {
  buildIleWorkCanvasActionUploadItem,
  type IleWorkCanvasPowEvent,
} from "@/lib/work-canvas/work-canvas-pow";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";

function titleGenModel(title: string): FlowGenModelRaw {
  const chapterTitle = title.trim() || "Problem";
  return {
    chapterTitle,
    rootId: "root",
    branches: [
      {
        id: "root",
        parentId: null,
        title: chapterTitle,
        question: `What still has to hold about ${chapterTitle}?`,
        territory: chapterTitle,
        observation: `${chapterTitle} is open.`,
        depth: 0,
        status: "open",
        edges: [],
      },
    ],
  };
}

export function parseProfessorTraceActions(value: unknown): IleWorkCanvasPowEvent[] {
  if (!Array.isArray(value)) return [];
  const out: IleWorkCanvasPowEvent[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const rec = row as Record<string, unknown>;
    const toolAction = String(rec.toolAction || rec.tool_action || "").trim();
    if (!toolAction) continue;
    const metadata =
      rec.metadata && typeof rec.metadata === "object" && !Array.isArray(rec.metadata)
        ? (rec.metadata as Record<string, unknown>)
        : {};
    out.push({
      toolName: "canvas",
      toolAction: toolAction as IleWorkCanvasPowEvent["toolAction"],
      metadata,
    });
  }
  return out;
}

function catalogRowsFromActions(actions: readonly IleWorkCanvasPowEvent[]): CatalogPowRow[] {
  const rows: CatalogPowRow[] = [];
  actions.forEach((event, index) => {
    const item = buildIleWorkCanvasActionUploadItem("professor-reference", event, index + 1);
    if (!item) return;
    rows.push({
      type: "tool",
      tool_name: item.toolName,
      tool_action: item.toolAction,
      timestamp_ms: item.timestampMs,
      payload: item.payload,
      metadata: item.metadata ?? null,
    });
  });
  return rows;
}

export function professorPathRawFromCanvas(input: {
  title?: string;
  scene?: IleWorkCanvasScene | null;
  actions?: readonly IleWorkCanvasPowEvent[] | null;
}): FlowEmbeddingRaw | null {
  const scene = input.scene ?? null;
  const actions = parseProfessorTraceActions(input.actions);
  if (!flowOpeningCanvasHasContent(scene) && actions.length === 0) return null;
  const rows: CatalogPowRow[] = catalogRowsFromActions(actions);
  if (flowOpeningCanvasHasContent(scene)) {
    const upload = buildCanvasMermaidDocumentUploadItem("professor-reference", scene, {
      trigger: "end",
      actionCount: actions.length,
      timestampMs: rows.length + 1,
    });
    rows.push({
      type: "tool",
      tool_name: upload.toolName,
      tool_action: upload.toolAction,
      timestamp_ms: upload.timestampMs,
      payload: upload.payload,
      metadata: upload.metadata ?? null,
    });
  }
  const raw: FlowEmbeddingRaw = {
    flowKind: "verify",
    genModel: titleGenModel(input.title || ""),
    projectedPolicy: null,
    pow: toCatalogRows(rows),
  };
  return recoverFlowEmbeddingRaw(raw);
}

export function parseProfessorPathRaw(value: unknown): FlowEmbeddingRaw | null {
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return null;
    try {
      return recoverFlowEmbeddingRaw(JSON.parse(text));
    } catch {
      return null;
    }
  }
  return recoverFlowEmbeddingRaw(value);
}
