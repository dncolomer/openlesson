/**
 * Mandatory Work-canvas Mermaid snapshots. Always on: cadence plus a forced
 * snapshot at session end. Encoded with the rest of the session PoW.
 */

import type { IleProofOfWorkUploadItem } from "@/lib/session-pow-item";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas-scene";
import {
  ileWorkCanvasMermaidSnapshot,
  utf8ByteLength,
  utf8Truncate,
} from "@/lib/work-canvas/work-canvas-mermaid";
import {
  CANVAS_SNAPSHOT_EMBED_BUDGET_BYTES,
  CANVAS_SNAPSHOT_FIRST_DELAY_MS,
  CANVAS_SNAPSHOT_MAX_PER_SESSION,
  CANVAS_SNAPSHOT_MIN_INTERVAL_MS,
  CANVAS_SNAPSHOT_PAYLOAD_MAX_BYTES,
  CANVAS_SNAPSHOT_PERIODIC_ACTIONS,
  CANVAS_SNAPSHOT_PERIODIC_MS,
} from "@/lib/pow-catalog/constants";

export {
  CANVAS_SNAPSHOT_EMBED_BUDGET_BYTES,
  CANVAS_SNAPSHOT_FIRST_DELAY_MS,
  CANVAS_SNAPSHOT_MAX_PER_SESSION,
  CANVAS_SNAPSHOT_MIN_INTERVAL_MS,
  CANVAS_SNAPSHOT_PAYLOAD_MAX_BYTES,
  CANVAS_SNAPSHOT_PERIODIC_ACTIONS,
  CANVAS_SNAPSHOT_PERIODIC_MS,
};

export const CANVAS_DOCUMENT_TOOL_NAME = "canvas" as const;
export const CANVAS_DOCUMENT_TOOL_ACTION = "canvas_document" as const;
export const CANVAS_DOCUMENT_MIME = "text/plain";
export const CANVAS_DOCUMENT_SCHEMA = "canvas-mermaid-v1";
export const DIED_BEFORE_FIRST_SNAPSHOT_LOG = "[canvas-snapshot] died_before_first_snapshot";

export type CanvasSnapshotTrigger = "first" | "periodic" | "end";

let diedBeforeFirstSnapshotCount = 0;

export function getDiedBeforeFirstSnapshotCount(): number {
  return diedBeforeFirstSnapshotCount;
}

export function resetDiedBeforeFirstSnapshotCount(): void {
  diedBeforeFirstSnapshotCount = 0;
}

export function logDiedBeforeFirstSnapshot(fields?: {
  sessionId?: string;
  actionCount?: number;
}): void {
  diedBeforeFirstSnapshotCount += 1;
  console.warn(DIED_BEFORE_FIRST_SNAPSHOT_LOG, {
    count: diedBeforeFirstSnapshotCount,
    session_id: fields?.sessionId ?? null,
    action_count: fields?.actionCount ?? 0,
  });
}

export function isCanvasDocumentPowRow(row: {
  tool_name?: string | null;
  tool_action?: string | null;
}): boolean {
  return String(row.tool_action || "").trim().toLowerCase() === CANVAS_DOCUMENT_TOOL_ACTION;
}

export async function canvasSnapshotContentHash(payload: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class FlowCanvasCaptureClock {
  private actionCount = 0;
  private actionsAtLastSnapshot = 0;
  private firstActionAt: number | null = null;
  private lastSnapshotAt: number | null = null;
  private lastContentHash: string | null = null;
  private snapshotCount = 0;
  private firstSnapshotTaken = false;

  /** Any board event, including batched pan/zoom/hover/keystroke, starts the clock. */
  noteBoardActivity(now = Date.now()): void {
    if (this.firstActionAt == null) this.firstActionAt = now;
  }

  note(actionCount: number, now = Date.now()): void {
    const n = Math.max(0, Math.floor(Number(actionCount) || 0));
    if (n <= 0) return;
    this.noteBoardActivity(now);
    this.actionCount += n;
  }

  hasBoardActivity(): boolean {
    return this.firstActionAt != null;
  }

  hasFirstSnapshot(): boolean {
    return this.firstSnapshotTaken;
  }

  shouldCapture(now = Date.now()): CanvasSnapshotTrigger | null {
    if (this.firstActionAt == null) return null;
    if (this.snapshotCount >= CANVAS_SNAPSHOT_MAX_PER_SESSION) return null;
    if (this.lastSnapshotAt != null && now - this.lastSnapshotAt < CANVAS_SNAPSHOT_MIN_INTERVAL_MS) {
      return null;
    }
    if (!this.firstSnapshotTaken) {
      return now - this.firstActionAt >= CANVAS_SNAPSHOT_FIRST_DELAY_MS ? "first" : null;
    }
    const actionsSince = this.actionCount - this.actionsAtLastSnapshot;
    const elapsed = now - (this.lastSnapshotAt ?? this.firstActionAt);
    if (actionsSince >= CANVAS_SNAPSHOT_PERIODIC_ACTIONS || elapsed >= CANVAS_SNAPSHOT_PERIODIC_MS) {
      return "periodic";
    }
    return null;
  }

  shouldForceEnd(): boolean {
    if (this.firstActionAt == null) return false;
    return this.snapshotCount < CANVAS_SNAPSHOT_MAX_PER_SESSION;
  }

  shouldSkipHash(hash: string): boolean {
    return Boolean(hash) && this.snapshotCount > 0 && this.lastContentHash === hash;
  }

  markAttempt(hash: string, now = Date.now(), stored: boolean): void {
    this.lastSnapshotAt = now;
    this.actionsAtLastSnapshot = this.actionCount;
    if (!stored) return;
    this.lastContentHash = hash;
    this.firstSnapshotTaken = true;
    this.snapshotCount += 1;
  }

  stats(): { actionCount: number; snapshotCount: number } {
    return { actionCount: this.actionCount, snapshotCount: this.snapshotCount };
  }
}

export function buildCanvasMermaidDocumentUploadItem(
  sessionId: string,
  scene: IleWorkCanvasScene | null | undefined,
  input?: {
    actionCount?: number;
    trigger?: CanvasSnapshotTrigger;
    timestampMs?: number;
    contentHash?: string;
  },
): IleProofOfWorkUploadItem {
  const timestampMs = input?.timestampMs ?? Date.now();
  const actionCount = Math.max(0, Math.floor(Number(input?.actionCount) || 0));
  const trigger: CanvasSnapshotTrigger = input?.trigger ?? "periodic";
  const snapshot = ileWorkCanvasMermaidSnapshot(scene);
  const capped = utf8Truncate(snapshot.payload, CANVAS_SNAPSHOT_PAYLOAD_MAX_BYTES);
  const truncated = snapshot.truncated || capped !== snapshot.payload;
  const payload = capped.startsWith("flowchart") ? capped : `flowchart TB\n  empty["empty board"]`;
  return {
    kind: "tool",
    mimeType: CANVAS_DOCUMENT_MIME,
    fileName: `canvas-document-${timestampMs}.mmd`,
    payload,
    timestampMs,
    toolName: CANVAS_DOCUMENT_TOOL_NAME,
    toolAction: CANVAS_DOCUMENT_TOOL_ACTION,
    metadata: {
      schema: CANVAS_DOCUMENT_SCHEMA,
      format: "mermaid",
      trigger,
      action_count: actionCount,
      element_count: snapshot.elementCount,
      node_count: snapshot.nodeCount,
      edge_count: snapshot.edgeCount,
      truncated,
      ...(input?.contentHash ? { content_hash: input.contentHash } : {}),
      session_id: sessionId,
    },
  };
}

export function canvasSnapshotPayloadBytes(payload: string | null | undefined): number {
  return utf8ByteLength(String(payload || ""));
}
