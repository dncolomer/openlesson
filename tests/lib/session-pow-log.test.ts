import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DIGITAL_CANVAS_POW_MODEL_ID,
  DIGITAL_CANVAS_POW_MODEL_V1,
  findPowCatalogAction,
  getPowModel,
  powActionToolActionVariants,
  powModelDisplayName,
} from "@/lib/pow-models";
import {
  appendSessionPowLog,
  emitSessionPowHudEvents,
  formatSessionPowLogLine,
  isSessionDeveloperModeShortcut,
  mergeSessionPowLogCounts,
  sessionPowLogEntriesFromCanvas,
  subscribeSessionPowHudEvents,
} from "@/lib/session-pow-log";
import { ILE_WORK_CANVAS_RETIRED_COMMAND_POW_IDS } from "@/lib/work-canvas/work-canvas-pow";

describe("session-pow-log catalog alignment", () => {
  it("resolves the active model title and id from the registry", () => {
    const model = getPowModel();
    expect(model.id).toBe(DIGITAL_CANVAS_POW_MODEL_ID);
    expect(model.id).toBe("digital-canvas@1");
    expect(powModelDisplayName(model)).toBe("Digital Canvas Model v1");
  });

  it("maps every catalog action and pipe-delimited tool_action variant 1-to-1", () => {
    for (const spec of DIGITAL_CANVAS_POW_MODEL_V1.actions) {
      const variants = powActionToolActionVariants(spec);
      const actions = variants.length ? variants : ["catalog-any"];

      for (const variant of actions) {
        const matched = findPowCatalogAction(
          { toolName: spec.toolName, toolAction: variant },
          DIGITAL_CANVAS_POW_MODEL_V1,
        );
        expect(matched?.id).toBe(spec.id);

        const { entries } = sessionPowLogEntriesFromCanvas(
          [{ toolName: spec.toolName, toolAction: variant, metadata: {} }],
          { at: 1_000, fromId: 0 },
        );
        expect(entries).toHaveLength(1);
        expect(entries[0].catalogId).toBe(spec.id);
        expect(entries[0].label).toBe(spec.label);
        expect(entries[0].action).toBe(variant);
      }
    }
  });

  it("rejects retired, transport-wrapper, and ad-hoc actions not in the catalog", () => {
    const invalidEvents = [
      ...ILE_WORK_CANVAS_RETIRED_COMMAND_POW_IDS.map((id) => ({
        toolName: "canvas",
        toolAction: id,
      })),
      { toolName: "canvas", toolAction: "canvas_draw" },
      { toolName: "canvas", toolAction: "made_up_action" },
      { toolName: "other-tool", toolAction: "draw_text" },
      { toolName: "canvas", toolAction: "" },
    ];

    const { entries } = sessionPowLogEntriesFromCanvas(invalidEvents, { at: 1_000, fromId: 0 });
    expect(entries).toEqual([]);
  });

  it("preserves privacy for paste and keystroke_cadence (no clipboard text or typed characters)", () => {
    const { entries } = sessionPowLogEntriesFromCanvas(
      [
        {
          toolName: "canvas",
          toolAction: "paste",
          metadata: {
            content_types: ["text/plain"],
            text_length: 24,
            file_count: 0,
            // Even if stray sensitive fields were ever passed, they must never surface.
            text: "SUPER_SECRET_CLIPBOARD_TEXT",
            content: "SHOULD_NOT_APPEAR",
          },
        },
        {
          toolName: "canvas",
          toolAction: "keystroke_cadence",
          metadata: {
            count: 14,
            duration_ms: 1200,
            median_iki_ms: 85,
            backspace_count: 2,
            keys: "my-secret-password",
            chars: "my-secret-password",
          },
        },
      ],
      { at: 2_000, fromId: 0 },
    );

    expect(entries).toHaveLength(2);
    expect(entries[0].catalogId).toBe("canvas.paste");
    expect(entries[0].detail).toBe("text/plain · 24 chars");
    expect(formatSessionPowLogLine(entries[0])).not.toContain("SUPER_SECRET");
    expect(formatSessionPowLogLine(entries[0])).not.toContain("SHOULD_NOT_APPEAR");

    expect(entries[1].catalogId).toBe("canvas.keystroke_cadence");
    expect(entries[1].detail).toBe("14 keys · 1200ms · med 85ms · 2 del");
    expect(formatSessionPowLogLine(entries[1])).not.toContain("secret-password");
  });

  it("accumulates live catalog counts and respects log window limit", () => {
    const first = sessionPowLogEntriesFromCanvas(
      [
        { toolName: "canvas", toolAction: "draw_rectangle", metadata: { count: 1 } },
        { toolName: "canvas", toolAction: "draw_arrow", metadata: { count: 1 } },
        { toolName: "speech-segment", toolAction: "speech_stop", metadata: { event: "stop", segment_duration_ms: 1500 } },
      ],
      { at: 3_000, fromId: 0 },
    );
    const counts = mergeSessionPowLogCounts({}, first.entries);
    expect(counts).toEqual({
      "canvas.draw_rectangle": 1,
      "canvas.draw_arrow": 1,
      "speech-segment": 1,
    });

    const trimmed = appendSessionPowLog([], first.entries, 2);
    expect(trimmed).toHaveLength(2);
    expect(trimmed[1].catalogId).toBe("speech-segment");
    expect(trimmed[1].detail).toBe("stop · 1500ms");
  });

  it("supports Cmd+Ctrl+D, Cmd+D, and Ctrl+D shortcuts", () => {
    expect(isSessionDeveloperModeShortcut({ metaKey: true, ctrlKey: true, code: "KeyD" })).toBe(true);
    expect(isSessionDeveloperModeShortcut({ metaKey: true, key: "d" })).toBe(true);
    expect(isSessionDeveloperModeShortcut({ ctrlKey: true, key: "d" })).toBe(true);
    expect(isSessionDeveloperModeShortcut({ shiftKey: true, metaKey: true, key: "d" })).toBe(false);
    expect(isSessionDeveloperModeShortcut({ metaKey: true, key: "d", repeat: true })).toBe(false);
  });

  it("publishes and unsubscribes non-Excalidraw catalog HUD events", () => {
    const received: unknown[] = [];
    const unsubscribe = subscribeSessionPowHudEvents((events) => {
      received.push(...events);
    });
    emitSessionPowHudEvents([
      { toolName: "tap-idle-heartbeat", toolAction: "idle_heartbeat", metadata: { idle_duration_ms: 60_000 } },
    ]);
    unsubscribe();
    emitSessionPowHudEvents([{ toolName: "session-chat", toolAction: "chat_exchange" }]);

    expect(received).toHaveLength(1);
  });

  it("wires the overlay component to the registry rather than hardcoded labels", () => {
    const overlaySrc = fs.readFileSync(
      path.join(process.cwd(), "components/session-view/session-pow-log-overlay.tsx"),
      "utf8",
    );
    expect(overlaySrc).toContain("getPowModel");
    expect(overlaySrc).toContain("powModelDisplayName");
    expect(overlaySrc).toContain("model.actions");
    expect(overlaySrc).not.toContain(">PoW<");
  });
});
