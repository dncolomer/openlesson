/**
 * Turn an optional professor canvas solve into Path raw for host
 * POST /v1/problems. If the professor skipped the canvas, callers omit raw
 * so the host generates a reference.
 */

import {
  recoverFlowEmbeddingRaw,
  type FlowEmbeddingRaw,
  type FlowGenModelRaw,
} from "@/lib/flow-embedding";
import { toCatalogRows } from "@/lib/pow-catalog";
import {
  buildCanvasMermaidDocumentUploadItem,
} from "@/lib/work-canvas/flow-canvas-capture";
import { flowOpeningCanvasHasContent } from "@/lib/work-canvas/flow-opening-canvas";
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

export function professorPathRawFromCanvas(input: {
  title?: string;
  scene?: IleWorkCanvasScene | null;
}): FlowEmbeddingRaw | null {
  const scene = input.scene ?? null;
  if (!flowOpeningCanvasHasContent(scene)) return null;
  const upload = buildCanvasMermaidDocumentUploadItem("professor-reference", scene, {
    trigger: "end",
  });
  const raw: FlowEmbeddingRaw = {
    flowKind: "verify",
    genModel: titleGenModel(input.title || ""),
    projectedPolicy: null,
    pow: toCatalogRows([
      {
        type: "tool",
        tool_name: upload.toolName,
        tool_action: upload.toolAction,
        timestamp_ms: upload.timestampMs,
        payload: upload.payload,
        metadata: upload.metadata ?? null,
      },
    ]),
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
