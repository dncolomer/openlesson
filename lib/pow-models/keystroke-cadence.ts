/**
 * Privacy-preserving keystroke cadence tracker.
 *
 * Captures timing intervals, burst size, and Backspace/Delete count only.
 * Never records key values, typed characters, or text content.
 */

export type KeystrokeTargetKind = "canvas_text" | "prompt_bar" | "other";

export type KeystrokeCadenceBurst = {
  count: number;
  duration_ms: number;
  min_iki_ms: number | null;
  median_iki_ms: number | null;
  max_iki_ms: number | null;
  backspace_count: number;
  target_kind: KeystrokeTargetKind;
  started_at_ms: number;
  ended_at_ms: number;
};

export const KEYSTROKE_CADENCE_IDLE_FLUSH_MS = 2_000;
export const KEYSTROKE_CADENCE_MAX_BURST = 50;

function median(sorted: readonly number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid]!;
  return Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

export class KeystrokeCadenceTracker {
  private timestamps: number[] = [];
  private backspaceCount = 0;
  private targetKind: KeystrokeTargetKind = "other";
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly onBurst: (burst: KeystrokeCadenceBurst) => void;
  private readonly idleFlushMs: number;
  private readonly maxBurst: number;
  private readonly now: () => number;

  constructor(options: {
    onBurst: (burst: KeystrokeCadenceBurst) => void;
    idleFlushMs?: number;
    maxBurst?: number;
    now?: () => number;
  }) {
    this.onBurst = options.onBurst;
    this.idleFlushMs = options.idleFlushMs ?? KEYSTROKE_CADENCE_IDLE_FLUSH_MS;
    this.maxBurst = options.maxBurst ?? KEYSTROKE_CADENCE_MAX_BURST;
    this.now = options.now ?? (() => Date.now());
  }

  recordKey(input: {
    isBackspaceOrDelete?: boolean;
    targetKind?: KeystrokeTargetKind;
    timestampMs?: number;
  }): void {
    const t = typeof input.timestampMs === "number" ? input.timestampMs : this.now();
    const kind = input.targetKind ?? "other";

    // Flush if target surface changed mid-burst so timings stay cleanly separated.
    if (this.timestamps.length > 0 && kind !== this.targetKind) {
      this.flush();
    }

    this.targetKind = kind;
    this.timestamps.push(t);
    if (input.isBackspaceOrDelete) {
      this.backspaceCount += 1;
    }

    if (this.timestamps.length >= this.maxBurst) {
      this.flush();
      return;
    }

    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush();
    }, this.idleFlushMs);
  }

  flush(): KeystrokeCadenceBurst | null {
    this.clearTimer();
    if (this.timestamps.length === 0) return null;

    const times = this.timestamps;
    const backspaceCount = this.backspaceCount;
    const targetKind = this.targetKind;
    this.timestamps = [];
    this.backspaceCount = 0;

    const startedAt = times[0]!;
    const endedAt = times[times.length - 1]!;
    const intervals: number[] = [];
    for (let i = 1; i < times.length; i += 1) {
      intervals.push(Math.max(0, Math.round(times[i]! - times[i - 1]!)));
    }
    intervals.sort((a, b) => a - b);

    const burst: KeystrokeCadenceBurst = {
      count: times.length,
      duration_ms: Math.max(0, Math.round(endedAt - startedAt)),
      min_iki_ms: intervals.length ? intervals[0]! : null,
      median_iki_ms: median(intervals),
      max_iki_ms: intervals.length ? intervals[intervals.length - 1]! : null,
      backspace_count: backspaceCount,
      target_kind: targetKind,
      started_at_ms: startedAt,
      ended_at_ms: endedAt,
    };

    this.onBurst(burst);
    return burst;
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
