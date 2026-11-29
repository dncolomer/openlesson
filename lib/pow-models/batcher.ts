import type { IleProofOfWorkUploadItem } from "@/lib/session-evidence-buffer";
import { DIGITAL_CANVAS_POW_MODEL_V1 } from "./digital-canvas-v1";
import type { PowModelDefinition } from "./types";

export type BatchedPowEvent = {
  action: string;
  timestampMs: number;
  metadata?: Record<string, unknown>;
};

export type PowEventBatcherOptions = {
  sessionId: string;
  model?: PowModelDefinition;
  onFlush: (item: IleProofOfWorkUploadItem) => void;
  now?: () => number;
};

/**
 * Buffers high-frequency PoW events (pan, zoom, hover, keystroke_cadence)
 * and emits compact `behavior_batch` upload items on a timer, size cap,
 * tab-hide, or session end — eliminating per-event HTTP fan-out.
 */
export class PowEventBatcher {
  private readonly sessionId: string;
  private readonly model: PowModelDefinition;
  private readonly onFlush: (item: IleProofOfWorkUploadItem) => void;
  private readonly now: () => number;
  private buffer: BatchedPowEvent[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private batchIndex = 0;

  constructor(options: PowEventBatcherOptions) {
    this.sessionId = options.sessionId;
    this.model = options.model ?? DIGITAL_CANVAS_POW_MODEL_V1;
    this.onFlush = options.onFlush;
    this.now = options.now ?? (() => Date.now());
  }

  get pendingCount(): number {
    return this.buffer.length;
  }

  enqueue(event: {
    action: string;
    timestampMs?: number;
    metadata?: Record<string, unknown>;
  }): void {
    const timestampMs = typeof event.timestampMs === "number" ? event.timestampMs : this.now();
    this.buffer.push({
      action: event.action,
      timestampMs,
      ...(event.metadata ? { metadata: event.metadata } : {}),
    });

    if (this.buffer.length >= this.model.batching.maxEventsPerBatch) {
      this.flush();
      return;
    }

    if (!this.timer) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.flush();
      }, this.model.batching.flushIntervalMs);
    }
  }

  flush(): IleProofOfWorkUploadItem | null {
    this.clearTimer();
    if (this.buffer.length === 0) return null;

    const events = this.buffer;
    this.buffer = [];

    const t0 = events[0]!.timestampMs;
    const t1 = events[events.length - 1]!.timestampMs;
    const actionCounts: Record<string, number> = {};
    for (const ev of events) {
      actionCounts[ev.action] = (actionCounts[ev.action] ?? 0) + 1;
    }
    const actions = Object.keys(actionCounts);
    const batchIndex = this.batchIndex;
    this.batchIndex += 1;

    const toolAction = this.model.batching.batchedToolAction;
    const metadata: Record<string, unknown> = {
      via: "excalidraw",
      pow_model: this.model.id,
      batch: true,
      batch_index: batchIndex,
      event_count: events.length,
      actions,
      action_counts: actionCounts,
      t0,
      t1,
    };

    const item: IleProofOfWorkUploadItem = {
      kind: "tool",
      mimeType: "application/json",
      fileName: `pow-${toolAction}-${t0}-${batchIndex}.json`,
      payload: JSON.stringify({
        session_id: this.sessionId,
        pow_model: this.model.id,
        tool: "canvas",
        action: toolAction,
        t0,
        t1,
        batch_index: batchIndex,
        event_count: events.length,
        events: events.map((ev) => ({
          action: ev.action,
          timestamp_ms: ev.timestampMs,
          ...(ev.metadata ? { metadata: ev.metadata } : {}),
        })),
      }),
      timestampMs: t1,
      toolName: "canvas",
      toolAction,
      sampleCount: events.length,
      metadata,
    };

    this.onFlush(item);
    return item;
  }

  dispose(): void {
    this.flush();
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
