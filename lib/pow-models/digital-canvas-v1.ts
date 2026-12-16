import { listPowCatalogKinds, type PowCatalogEventKind } from "@/lib/pow-catalog/snapshot";
import type {
  PowActionCategory,
  PowActionSpec,
  PowDeliveryMode,
  PowModelDefinition,
  PowModelId,
  PowNotCapturedItem,
  PowPayloadFieldSpec,
  PowPrivacyClass,
} from "./types";

export const DIGITAL_CANVAS_POW_MODEL_ID: PowModelId = "digital-canvas@1";
export const DIGITAL_CANVAS_BATCH_ACTION = "behavior_batch" as const;

export const DIGITAL_CANVAS_BATCHED_ACTIONS = [
  "pan",
  "zoom",
  "hover",
  "keystroke_cadence",
] as const;

export type DigitalCanvasBatchedAction = (typeof DIGITAL_CANVAS_BATCHED_ACTIONS)[number];

const LABEL_BY_KIND: Record<string, string> = {
  simulated: "Simulation origin",
  session_policy: "Hidden-state walk step",
  "unsys.dwell": "Simulator occupancy check",
  "canvas.draw": "Canvas draw command",
  "canvas.append": "Simulator append note",
  "canvas.replace": "Simulator rewrite note",
  "canvas.concepts": "Canvas concepts command",
  "canvas.refactor": "Canvas refactor command",
  "canvas.simplify": "Canvas simplify command",
  "canvas.select": "Simulator select",
  "canvas.erase": "Erase elements",
  "canvas.move": "Move or resize elements",
  "canvas.breakdown": "Canvas breakdown command",
  "canvas.commit": "Simulator commit",
  "canvas.scene": "Simulator board signature",
  "canvas.draw_text": "Add or edit text box",
  "canvas.draw_freedraw": "Freehand draw",
  "canvas.draw_rectangle": "Draw rectangle",
  "canvas.draw_diamond": "Draw diamond",
  "canvas.draw_ellipse": "Draw ellipse",
  "canvas.draw_arrow": "Draw arrow",
  "canvas.draw_line": "Draw line",
  "canvas.draw_image": "Place image",
  "canvas.draw_frame": "Draw frame",
  "canvas.delete": "Delete elements",
  "canvas.rotate": "Rotate elements",
  "canvas.multi_select": "Multi-select elements",
  "canvas.pan": "Pan viewport",
  "canvas.zoom": "Zoom viewport",
  "canvas.hover": "Hover board elements",
  "canvas.paste": "Clipboard paste",
  "canvas.undo": "Undo",
  "canvas.redo": "Redo",
  "canvas.keystroke_cadence": "Keystroke timing cadence",
  "canvas.window_focus": "Window focus",
  "canvas.window_blur": "Window blur",
  "canvas.visibility_change": "Tab visibility change",
  "canvas.behavior_batch": "Batched viewport and cadence",
  "canvas.expand_more": "Selection prompt",
  "canvas.board_prompt": "Canvas free-text prompt",
  "canvas.dictate": "Board dictation",
  "canvas.focus": "Canvas focus command",
  "canvas.next": "Canvas next command",
  "canvas.canvas_document": "Canvas Mermaid snapshot",
  "speech-segment": "Think-aloud speech segment",
  transcript: "Session completion transcript",
  "session-chat": "Assistant exchange",
  "tap-idle-heartbeat": "Idle heartbeat",
  "runner.prompt": "Challenge prompt",
};

function categoryForKind(kind: PowCatalogEventKind): PowActionCategory {
  const action = kind.tool_action;
  if (kind.tool_name === "speech-segment") return "speech";
  if (kind.tool_name === "tap-idle-heartbeat") return "idle";
  if (
    kind.tool_name === "session-chat" ||
    kind.tool_name === "transcript" ||
    kind.tool_name === "session_policy" ||
    kind.tool_name === "runner" ||
    kind.tool_name === "simulated" ||
    kind.tool_name === "unsys"
  ) {
    return "session";
  }
  if (action === "pan" || action === "zoom" || action === "hover" || action === "behavior_batch") {
    return "canvas-viewport";
  }
  if (action === "paste" || action === "undo" || action === "redo") return "clipboard-history";
  if (action === "keystroke_cadence") return "input-cadence";
  if (action === "window_focus" || action === "window_blur" || action === "visibility_change") {
    return "attention";
  }
  if (
    action === "expand_more" ||
    action === "board_prompt" ||
    action === "dictate" ||
    action === "focus" ||
    action === "next" ||
    action === "simplify" ||
    action === "breakdown" ||
    action === "concepts" ||
    action === "draw" ||
    action === "refactor"
  ) {
    return "canvas-ai";
  }
  return "canvas-edit";
}

function payloadFields(kind: PowCatalogEventKind): PowPayloadFieldSpec[] {
  const skip = new Set(["type", "tool_name", "tool_action"]);
  return [...kind.required_fields, ...kind.optional_fields]
    .filter((field) => !skip.has(field.name))
    .filter((field, index, list) => list.findIndex((item) => item.name === field.name) === index)
    .map((field) => ({
      name: field.name,
      type: field.type,
      description: field.notes || kind.notes,
    }));
}

function actionFromKind(kind: PowCatalogEventKind): PowActionSpec {
  const privacy: PowPrivacyClass = kind.privacy;
  const delivery = kind.delivery as PowDeliveryMode;
  return {
    id: kind.kind,
    toolName: kind.tool_name || kind.kind,
    toolAction: kind.tool_action || "(any)",
    category: categoryForKind(kind),
    label: LABEL_BY_KIND[kind.kind] || kind.kind,
    trigger: kind.trigger,
    payloadFields: payloadFields(kind),
    delivery,
    samplingNote: kind.notes,
    persistence: "proof_of_work",
    privacyClass: privacy,
    privacyNote:
      privacy === "content-included"
        ? "Includes submitted text for the session record."
        : "Records behavior only. Typed characters, pixels, and clipboard contents are not in this event.",
  };
}

const NOT_CAPTURED: readonly PowNotCapturedItem[] = [
  {
    label: "No raw microphone audio or webcam video",
    detail:
      "Audio and video binary uploads are blocked in code. When audio is enabled, only browser speech-to-text transcripts are recorded.",
  },
  {
    label: "No clipboard contents",
    detail:
      "Paste events log the clipboard MIME types and character length, never the pasted text, code, or image bytes.",
  },
  {
    label: "No raw keystroke characters or keylogger output",
    detail:
      "Keystroke cadence records burst counts, timing intervals, and Backspace/Delete counts - never which letters or keys were pressed.",
  },
  {
    label: "No raw stroke coordinates or pixel screenshots",
    detail:
      "Canvas edit events record element IDs, types, and counts. Board Mermaid snapshots are listed in the catalog and stored as text, not pixels.",
  },
  {
    label: "No data from other browser tabs or desktop applications",
    detail:
      "Window blur and tab visibility events only record that the verification tab gained or lost focus - never where the learner navigated or what else is open.",
  },
];

export const DIGITAL_CANVAS_POW_MODEL_V1: PowModelDefinition = {
  id: DIGITAL_CANVAS_POW_MODEL_ID,
  interfaceKind: "digital-canvas",
  name: "Digital Canvas Model",
  version: 1,
  summary:
    "Defines every event recorded during an Uncertain Systems whiteboard verification session, including canvas edits, viewport navigation, clipboard and undo/redo history, keystroke timing cadence, focus and tab visibility, speech transcripts when audio is enabled, idle heartbeats, session chat, completion transcripts, and the challenge prompt added at embed time.",
  batching: {
    flushIntervalMs: 5_000,
    maxEventsPerBatch: 40,
    batchedToolAction: DIGITAL_CANVAS_BATCH_ACTION,
    batchedActions: DIGITAL_CANVAS_BATCHED_ACTIONS,
  },
  actions: listPowCatalogKinds().map(actionFromKind),
  notCaptured: NOT_CAPTURED,
};
