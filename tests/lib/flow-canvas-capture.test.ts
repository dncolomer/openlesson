import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildCanvasMermaidDocumentUploadItem,
  CANVAS_DOCUMENT_MIME,
  CANVAS_DOCUMENT_SCHEMA,
  CANVAS_DOCUMENT_TOOL_ACTION,
  CANVAS_SNAPSHOT_EMBED_BUDGET_BYTES,
  CANVAS_SNAPSHOT_FIRST_DELAY_MS,
  CANVAS_SNAPSHOT_MIN_INTERVAL_MS,
  CANVAS_SNAPSHOT_PAYLOAD_MAX_BYTES,
  CANVAS_SNAPSHOT_PERIODIC_ACTIONS,
  CANVAS_SNAPSHOT_PERIODIC_MS,
  canvasSnapshotContentHash,
  DIED_BEFORE_FIRST_SNAPSHOT_LOG,
  FlowCanvasCaptureClock,
  getDiedBeforeFirstSnapshotCount,
  isCanvasDocumentPowRow,
  logDiedBeforeFirstSnapshot,
  resetDiedBeforeFirstSnapshotCount,
} from "@/lib/work-canvas/flow-canvas-capture";
import { ileWorkCanvasMermaid, utf8ByteLength } from "@/lib/work-canvas/work-canvas-mermaid";
import { serializeIleWorkCanvasScene } from "@/lib/work-canvas/work-canvas-scene";
import { storedRecordFileKind } from "@/lib/behavior-record";
import { acceptProductFlowPublish, emptyProductFlowDraft } from "@/lib/product-flow";
import { applyVerificationCommand, emptyVerificationState } from "@/lib/protocols/verification-flow";
import { regionSimulationProgressOverall } from "@/lib/regions/region-simulation";
import {
  applyCanvasSnapshotEmbedBudget,
  POW_CATALOG_REVISION,
  toCatalogRows,
} from "@/lib/pow-catalog";
import { buildFlowEmbeddingRaw, buildPublicVerificationEmbeddingPow } from "@/lib/flow-embedding";

const root = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function scene(elements: Array<Record<string, unknown>>) {
  return serializeIleWorkCanvasScene({ elements, appState: {}, files: {} });
}

describe("flow canvas snapshots", () => {
  afterEach(() => {
    resetDiedBeforeFirstSnapshotCount();
    vi.restoreAllMocks();
  });

  it("fires first after 10s, then every 8 actions or 60s, never more than once per 10s", () => {
    const clock = new FlowCanvasCaptureClock();
    const t0 = 1_000_000;
    expect(clock.shouldCapture(t0)).toBeNull();
    clock.note(1, t0);
    expect(clock.shouldCapture(t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS - 1)).toBeNull();
    expect(clock.shouldCapture(t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS)).toBe("first");
    clock.markAttempt("h1", t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS, true);

    clock.note(CANVAS_SNAPSHOT_PERIODIC_ACTIONS, t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS + 1);
    expect(
      clock.shouldCapture(t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS + CANVAS_SNAPSHOT_MIN_INTERVAL_MS - 1),
    ).toBeNull();
    expect(
      clock.shouldCapture(t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS + CANVAS_SNAPSHOT_MIN_INTERVAL_MS),
    ).toBe("periodic");
    clock.markAttempt("h2", t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS + CANVAS_SNAPSHOT_MIN_INTERVAL_MS, true);

    const later = t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS + CANVAS_SNAPSHOT_MIN_INTERVAL_MS;
    expect(clock.shouldCapture(later + CANVAS_SNAPSHOT_PERIODIC_MS)).toBe("periodic");
  });

  it("skips the same content hash and still forces an end snapshot", () => {
    const clock = new FlowCanvasCaptureClock();
    clock.note(1, 0);
    clock.markAttempt("same", CANVAS_SNAPSHOT_FIRST_DELAY_MS, true);
    expect(clock.shouldSkipHash("same")).toBe(true);
    expect(clock.shouldSkipHash("other")).toBe(false);
    expect(clock.shouldForceEnd()).toBe(true);
  });

  it("counts batched board activity so pan/zoom/hover sessions still snapshot", () => {
    const clock = new FlowCanvasCaptureClock();
    const t0 = 2_000_000;
    clock.noteBoardActivity(t0);
    expect(clock.hasBoardActivity()).toBe(true);
    expect(clock.shouldCapture(t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS - 1)).toBeNull();
    expect(clock.shouldCapture(t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS)).toBe("first");
    expect(clock.shouldForceEnd()).toBe(true);
    expect(clock.shouldCapture(t0 + CANVAS_SNAPSHOT_FIRST_DELAY_MS + CANVAS_SNAPSHOT_PERIODIC_MS)).toBe(
      "first",
    );
  });

  it("does not hash-skip until a snapshot was stored", () => {
    const clock = new FlowCanvasCaptureClock();
    clock.note(1, 0);
    expect(clock.shouldSkipHash("same")).toBe(false);
    clock.markAttempt("same", CANVAS_SNAPSHOT_FIRST_DELAY_MS, false);
    expect(clock.shouldSkipHash("same")).toBe(false);
    expect(clock.hasFirstSnapshot()).toBe(false);
    expect(clock.shouldForceEnd()).toBe(true);
    clock.markAttempt("same", CANVAS_SNAPSHOT_FIRST_DELAY_MS + CANVAS_SNAPSHOT_MIN_INTERVAL_MS, true);
    expect(clock.shouldSkipHash("same")).toBe(true);
  });

  it("logs a counter when the tab dies before the first snapshot", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    logDiedBeforeFirstSnapshot({ sessionId: "sess-1", actionCount: 3 });
    expect(getDiedBeforeFirstSnapshotCount()).toBe(1);
    expect(warn).toHaveBeenCalledWith(
      DIED_BEFORE_FIRST_SNAPSHOT_LOG,
      expect.objectContaining({ count: 1, session_id: "sess-1", action_count: 3 }),
    );
  });

  it("renders mermaid nodes and arrow bindings as raw payload", async () => {
    const mermaid = ileWorkCanvasMermaid(
      scene([
        { id: "a", type: "rectangle", x: 0, y: 0, width: 40, height: 20, text: "Start" },
        { id: "b", type: "diamond", x: 80, y: 0, width: 40, height: 20, text: "Gate" },
        {
          id: "c",
          type: "arrow",
          x: 0,
          y: 0,
          width: 80,
          height: 0,
          startBinding: { elementId: "a" },
          endBinding: { elementId: "b" },
        },
      ]),
    );
    expect(mermaid.startsWith("flowchart")).toBe(true);
    expect(mermaid).toContain('["Start"]');
    expect(mermaid).toContain('{"Gate"}');
    expect(mermaid).toContain("-->");
    expect(mermaid).not.toContain("```mermaid");
    expect(mermaid).not.toContain("# Work canvas");
  });

  it("stores raw mermaid under the 64 KB cap", async () => {
    const item = buildCanvasMermaidDocumentUploadItem("sess-1", scene([]), {
      actionCount: 8,
      trigger: "first",
      timestampMs: 1,
    });
    expect(item.toolName).toBe("canvas");
    expect(item.toolAction).toBe(CANVAS_DOCUMENT_TOOL_ACTION);
    expect(item.mimeType).toBe(CANVAS_DOCUMENT_MIME);
    expect(item.metadata?.schema).toBe(CANVAS_DOCUMENT_SCHEMA);
    expect(item.metadata?.trigger).toBe("first");
    expect(String(item.payload).startsWith("flowchart")).toBe(true);
    expect(item.payload).not.toContain("```mermaid");
    expect(utf8ByteLength(item.payload)).toBeLessThanOrEqual(CANVAS_SNAPSHOT_PAYLOAD_MAX_BYTES);
    const huge = scene(
      Array.from({ length: 800 }, (_, i) => ({
        id: `n${i}`,
        type: "rectangle",
        x: i,
        y: 0,
        width: 40,
        height: 20,
        text: `node-${i}-`.repeat(20),
      })),
    );
    const capped = buildCanvasMermaidDocumentUploadItem("sess-1", huge, {
      actionCount: 8,
      trigger: "periodic",
      timestampMs: 2,
    });
    expect(utf8ByteLength(capped.payload)).toBeLessThanOrEqual(CANVAS_SNAPSHOT_PAYLOAD_MAX_BYTES);
    expect(capped.metadata?.truncated).toBe(true);
    expect(
      storedRecordFileKind({
        type: "tool",
        tool_name: "canvas",
        tool_action: CANVAS_DOCUMENT_TOOL_ACTION,
        mime_type: CANVAS_DOCUMENT_MIME,
      }),
    ).toBe("document");
    const hash = await canvasSnapshotContentHash(item.payload);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("carries snapshots on embed and keeps pow_catalog_revision 2", () => {
    expect(POW_CATALOG_REVISION).toBe(2);
    const packed = buildPublicVerificationEmbeddingPow({
      source: "runner",
      prompt: "timeout complete",
      sequence: ["r1"],
      storedPow: [
        {
          type: "tool",
          tool_name: "canvas",
          tool_action: "draw_text",
          timestamp_ms: 40,
          payload: "lemma",
        },
        {
          type: "tool",
          tool_name: "canvas",
          tool_action: "canvas_document",
          timestamp_ms: 50,
          payload: "flowchart TB\n  older[\"old\"]",
        },
        {
          type: "tool",
          tool_name: "canvas",
          tool_action: "canvas_document",
          timestamp_ms: 90,
          payload: "flowchart TB\n  newer[\"new\"]",
        },
      ],
    });
    const raw = buildFlowEmbeddingRaw({
      flowKind: "verify",
      pow: packed,
    });
    const docs = raw.pow.filter((row) => row.tool_action === "canvas_document");
    expect(docs.map((row) => row.payload)).toEqual([
      "flowchart TB\n  older[\"old\"]",
      "flowchart TB\n  newer[\"new\"]",
    ]);
    expect(docs[1]?.payload).toContain("\n");
    expect(isCanvasDocumentPowRow({ tool_action: CANVAS_DOCUMENT_TOOL_ACTION })).toBe(true);
    expect(isCanvasDocumentPowRow({ tool_action: "draw_text" })).toBe(false);
  });

  it("timeout path keeps the latest stored snapshot within the 512 KB budget", () => {
    const latest = "flowchart TB\n  latest[\"keep\"]";
    const older = `flowchart TB\n  older["${"x".repeat(40)}"]`;
    const filler = "y".repeat(300_000);
    const rows = applyCanvasSnapshotEmbedBudget([
      {
        type: "tool",
        tool_name: "canvas",
        tool_action: "canvas_document",
        timestamp_ms: 10,
        payload: older,
      },
      {
        type: "tool",
        tool_name: "canvas",
        tool_action: "canvas_document",
        timestamp_ms: 30,
        payload: latest,
      },
      {
        type: "tool",
        tool_name: "canvas",
        tool_action: "canvas_document",
        timestamp_ms: 20,
        payload: `flowchart TB\n  mid["${filler}"]`,
      },
    ]);
    expect(rows.some((row) => row.payload === latest)).toBe(true);
    const catalog = toCatalogRows([
      ...rows,
      { type: "tool", tool_name: "canvas", tool_action: "draw_text", timestamp_ms: 5, payload: "a" },
    ]);
    expect(catalog.some((row) => row.tool_action === "draw_text")).toBe(true);
    expect(catalog.some((row) => row.payload === latest)).toBe(true);
    expect(CANVAS_SNAPSHOT_EMBED_BUDGET_BYTES).toBe(512 * 1024);
  });

  it("publishes without a Canvas Capture setting", async () => {
    const accepted = acceptProductFlowPublish({
      ...emptyProductFlowDraft(),
      name: "Limits",
      topic: "epsilon-delta",
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted).not.toHaveProperty("canvasCapture");
    const created = applyVerificationCommand(emptyVerificationState(), {
      type: "create",
      ownerUserId: "u1",
      name: "Limits",
      topic: "epsilon-delta",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.flow).not.toHaveProperty("canvasCapture");
  });

  it("wires authoring, claim, and run progress bars", () => {
    expect(existsSync(join(root, "supabase/archive/migrations-pre-20261128/20261125140000_flow_canvas_capture.sql"))).toBe(
      true,
    );
    expect(read("lib/pow-api/agent-flow-management.ts")).not.toContain("canvasCapture");
    expect(read("lib/protocols/verification-flow-repository.ts")).not.toContain("canvasCapture");
    expect(read("components/verify-session/verify-session-phases.tsx")).toContain(
      "buildCanvasMermaidDocumentUploadItem",
    );
    expect(read("components/verify-session/verify-session-phases.tsx")).toContain("pagehide");
    expect(read("components/verify-session/verify-session-phases.tsx")).toContain("beaconTapWorkCanvasPow");
    expect(read("components/verify-session/verify-session-phases.tsx")).toContain(
      "if (batchedCount) snapshotClockRef.current.noteBoardActivity()",
    );
    expect(read("components/verify-session/verify-session-phases.tsx")).toContain(
      "if (result.ok) clock.markAttempt(hash, Date.now(), true)",
    );
    expect(read("components/verify-session/verify-session-phases.tsx")).toContain(
      "clock.markAttempt(hash, Date.now(), true);\n            return;",
    );
    expect(read("components/product-flow/region-simulation-setup.tsx")).toContain(
      "data-region-simulation-progress-overall",
    );
    expect(regionSimulationProgressOverall([
      { strategyId: "a", strategyName: "A", done: 3, total: 10 },
      { strategyId: "b", strategyName: "B", done: 1, total: 10 },
    ]).percent).toBe(20);
  });

  it("has no canvasCapture references in app code", () => {
    const files = [
      "lib/pow-api/agent-flow-management.ts",
      "lib/protocols/verification-flow.ts",
      "lib/protocols/verification-flow-repository.ts",
      "lib/product-flow.ts",
      "components/VerifySessionClient.tsx",
      "components/VerificationFlowRunner.tsx",
      "components/verify-session/verify-session-phases.tsx",
      "lib/flow-embedding.ts",
      "lib/pow-catalog/adapter.ts",
    ];
    for (const file of files) {
      expect(read(file), file).not.toContain("canvasCapture");
    }
    expect(read("components/session-view/session-policy-context.tsx")).not.toContain("canvasCapture");
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).not.toContain("canvasCapture");
  });
});
