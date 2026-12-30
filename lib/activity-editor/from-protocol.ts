import {
  canvasWorkIsReady,
  emptyCanvasWorkState,
  liveCanvasItemCount,
  type ActivityCanvasWorkState,
  type ActivityEditorDraftPayload,
} from "@/lib/activity-editor/draft";
import { activityPublishedFromDraft } from "@/lib/activity-editor/published";
import { parseActivityRevision } from "@/lib/activity-editor/revision";
import {
  parseProblemCommandsConfig,
  serializeProblemCommandsConfig,
} from "@/lib/extended-commands";
import type { PresentedAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";

function text(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function commandsJsonFromProtocol(commands: unknown): string {
  if (commands == null || commands === "") return "";
  if (typeof commands === "string" && !commands.trim()) return "";
  try {
    const parsed = parseProblemCommandsConfig(
      typeof commands === "string" ? JSON.parse(commands) : commands,
      { strict: false },
    );
    const serialized = serializeProblemCommandsConfig(parsed);
    return serialized ? JSON.stringify(serialized) : "";
  } catch {
    return "";
  }
}

function boardFromProtocol(protocol: PresentedAgentProtocol): ActivityCanvasWorkState {
  const scene = parseFlowOpeningCanvasScene(protocol.opening_canvas_scene);
  if (!scene) return emptyCanvasWorkState();
  const itemCount = liveCanvasItemCount(scene);
  return {
    status: itemCount > 0 ? "saved" : "idle",
    scene,
    actions: [],
    itemCount,
    elapsedSeconds: 0,
    durationMinutes: null,
    updatedAt: null,
  };
}

export function activityEditorPayloadFromProtocol(input: {
  protocol: PresentedAgentProtocol;
  referenceReady?: boolean;
}): Partial<ActivityEditorDraftPayload> {
  const protocol = input.protocol;
  const name = text(protocol.name).trim();
  const problem = text(protocol.challenge).trim();
  const commands = commandsJsonFromProtocol(protocol.commands);
  const durationMinutes =
    protocol.duration_minutes != null && Number.isFinite(Number(protocol.duration_minutes))
      ? String(Math.round(Number(protocol.duration_minutes)))
      : "15";
  const board = boardFromProtocol(protocol);
  const reference = emptyCanvasWorkState();
  if (input.referenceReady) {
    reference.status = "saved";
    reference.itemCount = 1;
  }
  const published = activityPublishedFromDraft({
    activityId: protocol.id,
    publicToken: protocol.public_token,
    name,
    problem,
    durationMinutes,
    commands,
    referenceReady: input.referenceReady === true || canvasWorkIsReady(reference),
  });
  return {
    name,
    problem,
    note: "",
    commands,
    durationMinutes,
    board,
    reference,
    published,
    sourceActivityId: protocol.id,
    contentRevision: parseActivityRevision(protocol.content_revision),
  };
}
