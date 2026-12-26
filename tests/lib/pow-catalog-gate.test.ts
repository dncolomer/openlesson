import { describe, expect, it } from "vitest";
import {
  assertPowCatalogIngest,
  catalogProblemsForIngestRow,
  isPowCatalogInvalidError,
  listPowCatalogKinds,
  POW_CATALOG_INVALID_CODE,
  POW_CATALOG_VERSION,
  runnerPromptCatalogRow,
  storedProofToCatalogRow,
  toCatalogRows,
} from "@/lib/pow-catalog";
import { buildPublicVerificationEmbeddingPow } from "@/lib/flow-embedding";
import {
  ILE_WORK_CANVAS_COMMAND_POW_IDS,
  ILE_WORK_CANVAS_DICTATE_ACTION,
  ILE_WORK_CANVAS_USE_AND_PROMPT_ACTIONS,
} from "@/lib/work-canvas/work-canvas-pow";
import { TAP_IDLE_TOOL_NAME } from "@/lib/verify-session/verify-session-idle-pow";
import { TAP_SPEECH_TOOL_NAME } from "@/lib/verify-session/verify-session-speech-pow";
import {
  TAP_CHAT_TOOL_NAME,
  TAP_TRANSCRIPT_TOOL_NAME,
} from "@/lib/verify-session/verify-session-traces";
import { DIGITAL_CANVAS_POW_MODEL_V1 } from "@/lib/pow-models/digital-canvas-v1";

const EMITTERS: Array<{ type: string; tool_name: string; tool_action: string }> = [
  ...ILE_WORK_CANVAS_USE_AND_PROMPT_ACTIONS.map((tool_action) => ({
    type: "tool",
    tool_name: "canvas",
    tool_action,
  })),
  ...ILE_WORK_CANVAS_COMMAND_POW_IDS.map((tool_action) => ({
    type: "tool",
    tool_name: "canvas",
    tool_action,
  })),
  { type: "tool", tool_name: "canvas", tool_action: ILE_WORK_CANVAS_DICTATE_ACTION },
  { type: "tool", tool_name: "canvas", tool_action: "canvas_document" },
  { type: "tool", tool_name: TAP_IDLE_TOOL_NAME, tool_action: "idle_heartbeat" },
  { type: "tool", tool_name: TAP_SPEECH_TOOL_NAME, tool_action: "speech_start" },
  { type: "tool", tool_name: TAP_SPEECH_TOOL_NAME, tool_action: "speech_stop" },
  { type: "tool", tool_name: TAP_TRANSCRIPT_TOOL_NAME, tool_action: "complete" },
  { type: "tool", tool_name: TAP_TRANSCRIPT_TOOL_NAME, tool_action: "complete_impure" },
  { type: "tool", tool_name: TAP_TRANSCRIPT_TOOL_NAME, tool_action: "batch" },
  { type: "tool", tool_name: TAP_CHAT_TOOL_NAME, tool_action: "chat_exchange" },
  { type: "tool", tool_name: "canvas", tool_action: "board_prompt" },
  { type: "tool", tool_name: "session_policy", tool_action: "r1" },
  { type: "tool", tool_name: "runner", tool_action: "prompt" },
];

describe("pow-v1 ingest catalog", () => {
  it("vendors pow-v1 revision 2 without unrecorded hover, cadence, or simulator-only kinds", () => {
    expect(POW_CATALOG_VERSION).toBe("pow-v1");
    const kinds = listPowCatalogKinds().map((kind) => kind.kind);
    expect(kinds).toContain("runner.prompt");
    expect(kinds).toContain("simulated");
    expect(kinds).toContain("canvas.paste");
    expect(kinds).toContain("canvas.window_focus");
    expect(kinds).toContain("canvas.window_blur");
    expect(kinds).toContain("canvas.visibility_change");
    for (const dropped of [
      "canvas.hover",
      "canvas.keystroke_cadence",
      "canvas.append",
      "canvas.replace",
      "canvas.select",
      "canvas.commit",
      "canvas.scene",
    ]) {
      expect(kinds).not.toContain(dropped);
    }
    expect(kinds).not.toContain("eeg");
  });

  it("validates every live emitter against the snapshot", () => {
    for (const row of EMITTERS) {
      expect(catalogProblemsForIngestRow(row), `${row.tool_name}/${row.tool_action}`).toEqual([]);
      expect(() => assertPowCatalogIngest(row)).not.toThrow();
    }
  });

  it("rejects a non-catalog tool_name / tool_action", () => {
    const problems = catalogProblemsForIngestRow({
      type: "tool",
      tool_name: "canvas",
      tool_action: "canvas_draw",
    });
    expect(problems.length).toBeGreaterThan(0);
    try {
      assertPowCatalogIngest({ type: "tool", tool_name: "not-a-catalog-tool", tool_action: "draw" });
      throw new Error("expected ingest to refuse");
    } catch (error) {
      expect(isPowCatalogInvalidError(error)).toBe(true);
      if (isPowCatalogInvalidError(error)) {
        expect(error.status).toBe(422);
        expect(error.code).toBe(POW_CATALOG_INVALID_CODE);
      }
    }
  });

  it("builds the digital-canvas view from the snapshot", () => {
    const ids = DIGITAL_CANVAS_POW_MODEL_V1.actions.map((action) => action.id);
    expect(ids).toEqual(listPowCatalogKinds().map((kind) => kind.kind));
    expect(DIGITAL_CANVAS_POW_MODEL_V1.actions.length).toBe(listPowCatalogKinds().length);
  });

  it("adds runner.prompt at embed time", () => {
    const row = runnerPromptCatalogRow({ prompt: "prove the lemma" });
    expect(row).toMatchObject({
      type: "tool",
      tool_name: "runner",
      tool_action: "prompt",
      timestamp_ms: 1,
      payload: "prove the lemma",
    });
    const packed = buildPublicVerificationEmbeddingPow({
      source: "skill",
      prompt: "prove the lemma",
      sequence: ["r1"],
      storedPow: [
        { type: "tool", tool_name: "canvas", tool_action: "draw_text", timestamp_ms: 40 },
      ],
    });
    expect(packed[0]).toMatchObject({
      type: "tool",
      tool_name: "runner",
      tool_action: "prompt",
      payload: "prove the lemma",
    });
    expect(toCatalogRows(packed).some((item) => item.tool_action === "draw_text")).toBe(true);
    expect(
      storedProofToCatalogRow({
        proof_of_work_type: "tool",
        tool_name: "canvas",
        tool_action: "draw_text",
        timestamp_ms: 9,
        payload: "a lemma",
      }).tool_action,
    ).toBe("draw_text");
  });
});
