import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_POW_MODEL_ID,
  DIGITAL_CANVAS_BATCH_ACTION,
  DIGITAL_CANVAS_BATCHED_ACTIONS,
  DIGITAL_CANVAS_POW_MODEL_ID,
  DIGITAL_CANVAS_POW_MODEL_V1,
  KeystrokeCadenceTracker,
  PowEventBatcher,
  getPowModel,
  isPowActionBatched,
  isRegisteredPowModelId,
  listPowModels,
  resolvePowModelId,
  stampPowModelMetadata,
} from "@/lib/pow-models";
import {
  buildIleWorkCanvasActionUploadItem,
  buildIleWorkCanvasAttentionPowEvent,
  buildIleWorkCanvasHistoryPowEvent,
  buildIleWorkCanvasKeystrokeCadencePowEvent,
  buildIleWorkCanvasPastePowEvent,
} from "@/lib/work-canvas/work-canvas-pow";

const ROOT = join(__dirname, "../..");
const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8");

describe("Proof-of-Work Model registry & Digital Canvas v1 catalog", () => {
  it("registers digital-canvas@1 as the default versioned PoW model", () => {
    expect(DEFAULT_POW_MODEL_ID).toBe("digital-canvas@1");
    expect(DIGITAL_CANVAS_POW_MODEL_ID).toBe("digital-canvas@1");
    expect(isRegisteredPowModelId("digital-canvas@1")).toBe(true);
    expect(isRegisteredPowModelId("unknown@9")).toBe(false);
    expect(resolvePowModelId("unknown@9")).toBe("digital-canvas@1");
    expect(getPowModel("digital-canvas@1").version).toBe(1);
    expect(listPowModels().map((m) => m.id)).toContain("digital-canvas@1");
  });

  it("includes consolidated + newly added digital-canvas@1 actions with unique IDs", () => {
    const ids = DIGITAL_CANVAS_POW_MODEL_V1.actions.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const required of [
      "canvas.draw_text",
      "canvas.draw_freedraw",
      "canvas.delete",
      "canvas.erase",
      "canvas.paste",
      "canvas.undo",
      "canvas.redo",
      "canvas.keystroke_cadence",
      "canvas.pan",
      "canvas.zoom",
      "canvas.hover",
      "canvas.window_focus",
      "canvas.window_blur",
      "canvas.visibility_change",
      "canvas.draw",
      "canvas.board_prompt",
      "canvas.dictate",
      "speech-segment",
      "tap-idle-heartbeat",
      "session-chat",
      "transcript",
      "runner.prompt",
    ]) {
      expect(ids).toContain(required);
    }
    expect(DIGITAL_CANVAS_POW_MODEL_V1.notCaptured.length).toBeGreaterThanOrEqual(4);
  });

  it("stamps pow_model metadata without overwriting a valid registered model", () => {
    expect(stampPowModelMetadata({ via: "excalidraw" })).toEqual({
      via: "excalidraw",
      pow_model: "digital-canvas@1",
    });
    expect(stampPowModelMetadata({ pow_model: "invalid@9" })).toEqual({
      pow_model: "digital-canvas@1",
    });
  });

  it("identifies batched high-frequency actions", () => {
    for (const action of DIGITAL_CANVAS_BATCHED_ACTIONS) {
      expect(isPowActionBatched(action)).toBe(true);
    }
    expect(isPowActionBatched("draw_text")).toBe(false);
    expect(isPowActionBatched("paste")).toBe(false);
  });
});

describe("PowEventBatcher", () => {
  it("batches high-frequency events and flushes on timer and size threshold", () => {
    vi.useFakeTimers();
    try {
      const flushed: ReturnType<PowEventBatcher["flush"]>[] = [];
      let clock = 1_000;
      const batcher = new PowEventBatcher({
        sessionId: "sess-1",
        onFlush: (item) => flushed.push(item),
        now: () => clock,
      });

      batcher.enqueue({ action: "pan", metadata: { dx: 10, dy: 5 } });
      clock += 200;
      batcher.enqueue({ action: "zoom", metadata: { zoom: 1.25 } });
      expect(flushed).toHaveLength(0);
      expect(batcher.pendingCount).toBe(2);

      vi.advanceTimersByTime(DIGITAL_CANVAS_POW_MODEL_V1.batching.flushIntervalMs);
      expect(flushed).toHaveLength(1);
      const item = flushed[0]!;
      expect(item.toolName).toBe("canvas");
      expect(item.toolAction).toBe(DIGITAL_CANVAS_BATCH_ACTION);
      expect(item.metadata?.pow_model).toBe("digital-canvas@1");
      expect(item.metadata?.event_count).toBe(2);
      expect(item.metadata?.actions).toEqual(["pan", "zoom"]);
      const parsed = JSON.parse(item.payload);
      expect(parsed.pow_model).toBe("digital-canvas@1");
      expect(parsed.events).toHaveLength(2);

      for (let i = 0; i < DIGITAL_CANVAS_POW_MODEL_V1.batching.maxEventsPerBatch; i += 1) {
        clock += 50;
        batcher.enqueue({ action: "hover", metadata: { count: 1 } });
      }
      expect(flushed).toHaveLength(2);
      expect(flushed[1]?.metadata?.event_count).toBe(
        DIGITAL_CANVAS_POW_MODEL_V1.batching.maxEventsPerBatch,
      );
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("KeystrokeCadenceTracker", () => {
  it("computes timing intervals and backspace counts without storing any key text", () => {
    vi.useFakeTimers();
    try {
      const bursts: unknown[] = [];
      const tracker = new KeystrokeCadenceTracker({
        onBurst: (burst) => bursts.push(burst),
      });

      tracker.recordKey({ targetKind: "canvas_text", timestampMs: 1_000 });
      tracker.recordKey({ targetKind: "canvas_text", timestampMs: 1_120 });
      tracker.recordKey({ targetKind: "canvas_text", timestampMs: 1_300, isBackspaceOrDelete: true });
      tracker.recordKey({ targetKind: "canvas_text", timestampMs: 1_450 });

      const result = tracker.flush();
      expect(result).toEqual({
        count: 4,
        duration_ms: 450,
        min_iki_ms: 120,
        median_iki_ms: 150,
        max_iki_ms: 180,
        backspace_count: 1,
        target_kind: "canvas_text",
        started_at_ms: 1_000,
        ended_at_ms: 1_450,
      });
      expect(bursts).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Digital Canvas v1 new event builders", () => {
  it("builds privacy-safe paste, undo/redo, keystroke_cadence, and attention upload items", () => {
    const paste = buildIleWorkCanvasPastePowEvent({
      contentTypes: ["text/plain", "image/png"],
      textLength: 42,
      fileCount: 1,
    });
    const pasteItem = buildIleWorkCanvasActionUploadItem("s-1", paste, 5_000);
    expect(pasteItem?.toolAction).toBe("paste");
    expect(pasteItem?.metadata?.pow_model).toBe("digital-canvas@1");
    expect(pasteItem?.metadata?.text_length).toBe(42);
    expect(pasteItem?.metadata?.has_image).toBe(true);
    expect(pasteItem?.metadata).not.toHaveProperty("text");
    expect(pasteItem?.metadata).not.toHaveProperty("content");

    const undoItem = buildIleWorkCanvasActionUploadItem(
      "s-1",
      buildIleWorkCanvasHistoryPowEvent("undo"),
      5_001,
    );
    expect(undoItem?.toolAction).toBe("undo");

    const redoItem = buildIleWorkCanvasActionUploadItem(
      "s-1",
      buildIleWorkCanvasHistoryPowEvent("redo"),
      5_002,
    );
    expect(redoItem?.toolAction).toBe("redo");

    const cadenceItem = buildIleWorkCanvasActionUploadItem(
      "s-1",
      buildIleWorkCanvasKeystrokeCadencePowEvent({
        count: 3,
        duration_ms: 250,
        min_iki_ms: 100,
        median_iki_ms: 125,
        max_iki_ms: 150,
        backspace_count: 0,
        target_kind: "prompt_bar",
        started_at_ms: 4_000,
        ended_at_ms: 4_250,
      }),
      5_003,
    );
    expect(cadenceItem?.toolAction).toBe("keystroke_cadence");

    const blurItem = buildIleWorkCanvasActionUploadItem(
      "s-1",
      buildIleWorkCanvasAttentionPowEvent({ kind: "window_blur" }),
      5_004,
    );
    expect(blurItem?.toolAction).toBe("window_blur");
    expect(blurItem?.metadata?.focused).toBe(false);

    const visItem = buildIleWorkCanvasActionUploadItem(
      "s-1",
      buildIleWorkCanvasAttentionPowEvent({
        kind: "visibility_change",
        visibilityState: "hidden",
      }),
      5_005,
    );
    expect(visItem?.toolAction).toBe("visibility_change");
    expect(visItem?.metadata?.hidden).toBe(true);
  });
});

describe("Unified entry points & pow_model stamping", () => {
  it("persists session-chat PoW on public /v/[token] chat route and transcript on public end", () => {
    const publicChat = read("app/api/verification-flow/public/[token]/chat/route.ts");
    expect(publicChat).toContain("uploadWorkspaceProofOfWork");
    expect(publicChat).toContain("TAP_CHAT_TOOL_NAME");
    expect(publicChat).toContain("stampPowModelMetadata");

    const flow = read("components/verify-session/use-verify-session-flow.ts");
    expect(flow).toContain("postTutoringSessionComplete");
    expect(flow).toContain("tapSessionId: s.tapSessionIdRef.current");
  });

  it("stamps pow_model metadata across all active /api/verify/session PoW routes", () => {
    for (const route of [
      "app/api/verify/session/canvas/route.ts",
      "app/api/verify/session/speech/route.ts",
      "app/api/verify/session/idle/route.ts",
      "app/api/verify/session/complete/route.ts",
    ]) {
      expect(read(route)).toContain("stampPowModelMetadata");
    }
    const complete = read("app/api/verify/session/complete/route.ts");
    expect(complete).toContain("saveTranscript");
    const flow = read("components/verify-session/use-verify-session-flow.ts");
    expect(flow).toContain("saveTranscript");
    expect(flow).toContain("s.audioEnforced === true");
  });
});

describe("Public /proof-of-work transparency page", () => {
  it("is linked from footer and sitemap and obeys copy rules", () => {
    expect(read("components/Footer.tsx")).toContain("PROOF_OF_WORK_PATH");
    expect(read("app/sitemap.ts")).toContain("/proof-of-work");

    const pageSrc = read("app/proof-of-work/page.tsx");
    const catalogSrc = read("lib/pow-models/digital-canvas-v1.ts");
    expect(pageSrc).toContain("DIGITAL_CANVAS_POW_MODEL_V1");
    expect(pageSrc).toContain("pow-v1");

    const combined = `${pageSrc}\n${catalogSrc}`;
    expect(combined).toContain("Uncertain Systems");
    expect(combined).not.toMatch(/openlesson/i);
    expect(combined).not.toMatch(/\b(scoring|profiling|skill|landed)\b/i);
    expect(combined).not.toMatch(/\b(embedding|embeddings|flowcfg|v1\/embed)\b/i);
  });
});
