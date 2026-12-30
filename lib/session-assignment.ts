import {
  STUDENT_TOOL_PRESETS,
  studentToolsFromCommandsJson,
  type StudentToolId,
} from "@/lib/lti/student-tools";
import type { ProblemCommandsConfig } from "@/lib/extended-commands/types";
import {
  parseFlowOpeningCanvasScene,
} from "@/lib/work-canvas/flow-opening-canvas";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";
import type { ActivityCanvasWorkKind, ActivityEditorDraftPayload } from "@/lib/activity-editor/draft";

export type SessionAssignment = {
  title: string;
  problem: string;
  instructions: string;
};

export type SessionAssignmentFinish = {
  hasSubmitTab: boolean;
  answerBox: boolean;
  submitLabels: string[];
  hint: string;
};

function compact(value: unknown): string {
  return String(value || "").replace(/\s+/g, " ").trim();
}

export function sessionAssignmentFrom(input: {
  title?: string | null;
  problem?: string | null;
  instructions?: string | null;
}): SessionAssignment {
  return {
    title: compact(input.title),
    problem: String(input.problem || "").trim(),
    instructions: String(input.instructions || "").trim(),
  };
}

export function sessionAssignmentHasText(assignment: SessionAssignment): boolean {
  return Boolean(assignment.title || assignment.problem || assignment.instructions);
}

export function sessionAssignmentFromDraft(
  draft: Pick<ActivityEditorDraftPayload, "name" | "problem" | "note">,
): SessionAssignment {
  return sessionAssignmentFrom({
    title: draft.name,
    problem: draft.problem,
    instructions: draft.note,
  });
}

function submitLabelsFromIds(ids: readonly StudentToolId[]): string[] {
  const labels: string[] = [];
  for (const id of ids) {
    const row = STUDENT_TOOL_PRESETS.find((tool) => tool.id === id);
    if (row?.name) labels.push(row.name);
  }
  return labels;
}

export function sessionAssignmentFinishFromCommands(input: {
  commandsJson?: string | null;
  commandsConfig?: ProblemCommandsConfig | null;
  finishAction: "save" | "end_session";
}): SessionAssignmentFinish {
  const fromJson = studentToolsFromCommandsJson(String(input.commandsJson || ""));
  const fromConfigIds = (input.commandsConfig?.commands ?? [])
    .filter((command) => command.tab === "submit")
    .map((command) => STUDENT_TOOL_PRESETS.find((row) => row.commandName === command.name)?.id)
    .filter((id): id is StudentToolId => Boolean(id));
  const presetIds = fromJson.presetIds.length ? fromJson.presetIds : fromConfigIds;
  const labels = submitLabelsFromIds(presetIds);
  const answerBox = presetIds.includes("answer_box");
  const finish =
    input.finishAction === "save"
      ? "Press Save when you are finished."
      : "Press End session, or wait for the clock, when you are finished.";
  if (answerBox) {
    return {
      hasSubmitTab: true,
      answerBox: true,
      submitLabels: labels,
      hint: `Open the Submit tab and use Answer box to hand in the result. ${finish}`,
    };
  }
  if (labels.length) {
    const named = labels.length === 1 ? labels[0] : labels.join(", ");
    return {
      hasSubmitTab: true,
      answerBox: false,
      submitLabels: labels,
      hint: `Open the Submit tab and use ${named} to hand in your work. ${finish}`,
    };
  }
  return {
    hasSubmitTab: false,
    answerBox: false,
    submitLabels: [],
    hint: `Write your solution on the canvas. ${finish}`,
  };
}

export function commandsConfigHasSubmitTab(config: ProblemCommandsConfig | null | undefined): boolean {
  if (!config) return false;
  if (config.sidePanel?.tabs?.some((tab) => tab.id === "submit")) return true;
  return (config.commands ?? []).some((command) => command.tab === "submit");
}

/** Reference solve starts from a saved starting board when the reference scene is still empty. */
export function activitySolveOpeningScene(
  kind: ActivityCanvasWorkKind,
  draft: Pick<ActivityEditorDraftPayload, "board" | "reference">,
): IleWorkCanvasScene | null {
  if (kind === "board") return parseFlowOpeningCanvasScene(draft.board.scene);
  return (
    parseFlowOpeningCanvasScene(draft.reference.scene) ||
    parseFlowOpeningCanvasScene(draft.board.scene)
  );
}
