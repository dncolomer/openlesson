/**
 * Contract: every live emitter kind is in the vendored pow-v1 snapshot.
 */
import {
  catalogProblemsForIngestRow,
  listPowCatalogKinds,
  POW_CATALOG_REVISION,
  POW_CATALOG_VERSION,
} from "@/lib/pow-catalog";
import {
  ILE_WORK_CANVAS_COMMAND_POW_IDS,
  ILE_WORK_CANVAS_DICTATE_ACTION,
  ILE_WORK_CANVAS_POW_TOOL_NAME,
  ILE_WORK_CANVAS_USE_AND_PROMPT_ACTIONS,
} from "@/lib/work-canvas/work-canvas-pow";
import { CANVAS_DOCUMENT_TOOL_ACTION } from "@/lib/work-canvas/flow-canvas-capture";
import { TAP_IDLE_TOOL_NAME } from "@/lib/verify-session/verify-session-idle-pow";
import { TAP_SPEECH_TOOL_NAME } from "@/lib/verify-session/verify-session-speech-pow";
import {
  TAP_CHAT_TOOL_NAME,
  TAP_TRANSCRIPT_TOOL_NAME,
} from "@/lib/verify-session/verify-session-traces";

const errors: string[] = [];

function expectValid(label: string, row: { type: string; tool_name: string; tool_action: string }) {
  const problems = catalogProblemsForIngestRow(row);
  if (problems.length) {
    errors.push(`${label}: ${problems.map((p) => p.message).join("; ")}`);
  }
}

if (POW_CATALOG_VERSION !== "pow-v1") {
  errors.push(`expected catalog version pow-v1, got ${POW_CATALOG_VERSION}`);
}
if (POW_CATALOG_REVISION !== 2) {
  errors.push(`expected catalog revision 2, got ${POW_CATALOG_REVISION}`);
}

for (const action of ILE_WORK_CANVAS_USE_AND_PROMPT_ACTIONS) {
  expectValid(`canvas/${action}`, {
    type: "tool",
    tool_name: ILE_WORK_CANVAS_POW_TOOL_NAME,
    tool_action: action,
  });
}
for (const action of ILE_WORK_CANVAS_COMMAND_POW_IDS) {
  expectValid(`canvas/${action}`, {
    type: "tool",
    tool_name: ILE_WORK_CANVAS_POW_TOOL_NAME,
    tool_action: action,
  });
}
expectValid("canvas/dictate", {
  type: "tool",
  tool_name: ILE_WORK_CANVAS_POW_TOOL_NAME,
  tool_action: ILE_WORK_CANVAS_DICTATE_ACTION,
});
expectValid("canvas/canvas_document", {
  type: "tool",
  tool_name: ILE_WORK_CANVAS_POW_TOOL_NAME,
  tool_action: CANVAS_DOCUMENT_TOOL_ACTION,
});
expectValid("idle", {
  type: "tool",
  tool_name: TAP_IDLE_TOOL_NAME,
  tool_action: "idle_heartbeat",
});
expectValid("speech_start", {
  type: "tool",
  tool_name: TAP_SPEECH_TOOL_NAME,
  tool_action: "speech_start",
});
expectValid("speech_stop", {
  type: "tool",
  tool_name: TAP_SPEECH_TOOL_NAME,
  tool_action: "speech_stop",
});
expectValid("transcript/complete", {
  type: "tool",
  tool_name: TAP_TRANSCRIPT_TOOL_NAME,
  tool_action: "complete",
});
expectValid("transcript/complete_impure", {
  type: "tool",
  tool_name: TAP_TRANSCRIPT_TOOL_NAME,
  tool_action: "complete_impure",
});
expectValid("transcript/batch", {
  type: "tool",
  tool_name: TAP_TRANSCRIPT_TOOL_NAME,
  tool_action: "batch",
});
expectValid("chat_exchange", {
  type: "tool",
  tool_name: TAP_CHAT_TOOL_NAME,
  tool_action: "chat_exchange",
});
expectValid("session_policy", {
  type: "tool",
  tool_name: "session_policy",
  tool_action: "r1",
});
expectValid("runner.prompt", {
  type: "tool",
  tool_name: "runner",
  tool_action: "prompt",
});
expectValid("board_prompt", {
  type: "tool",
  tool_name: "canvas",
  tool_action: "board_prompt",
});

const retired = catalogProblemsForIngestRow({
  type: "tool",
  tool_name: "canvas",
  tool_action: "ask",
});
if (!retired.length) {
  errors.push("retired canvas/ask should be rejected by the ingest gate");
}

const kinds = listPowCatalogKinds();
if (kinds.length < 42) {
  errors.push(`expected at least 42 kinds (sim-only still listed), got ${kinds.length}`);
}

if (errors.length) {
  process.stderr.write(`${errors.join("\n")}\n`);
  process.exit(1);
}

process.stdout.write(
  `pow:check ok — ${kinds.length} kinds, revision ${POW_CATALOG_REVISION}\n`,
);
