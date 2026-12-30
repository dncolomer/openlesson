import { createElement } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AssignmentPanel } from "@/components/session-view/assignment-panel";
import { emptyActivityEditorDraft } from "@/lib/activity-editor/draft";
import {
  activitySolveOpeningScene,
  commandsConfigHasSubmitTab,
  sessionAssignmentFinishFromCommands,
  sessionAssignmentFrom,
  sessionAssignmentFromDraft,
  sessionAssignmentHasText,
} from "@/lib/session-assignment";
import { defaultStudentInputCommandsJson, parsedCommandsFromJson } from "@/lib/lti/student-tools";
import {
  convertToExcalidrawElements,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function el(type: string, id: string, extra: Record<string, unknown> = {}): IleWorkCanvasElement {
  const [converted] = convertToExcalidrawElements(
    [{ type, id, x: 40, y: 40, width: 80, height: 60, text: String(extra.text || id), ...extra }],
    { regenerateIds: false },
  );
  return { ...converted, ...extra, id, type } as IleWorkCanvasElement;
}

function scene(elements: IleWorkCanvasElement[]): IleWorkCanvasScene {
  return { elements, appState: { zoom: { value: 1 } }, files: {} };
}

describe("session assignment", () => {
  it("shows title, what users solve, and instructions in a panel that starts open", () => {
    const assignment = sessionAssignmentFrom({
      title: "Addition",
      problem: "What is 2+2 and 4+6 and 37 + 137 and 1002 + 4242?",
      instructions: "Work on the canvas. Write the steps you take.",
    });
    expect(sessionAssignmentHasText(assignment)).toBe(true);
    const html = renderToStaticMarkup(
      createElement(AssignmentPanel, {
        assignment,
        finishHint: sessionAssignmentFinishFromCommands({
          commandsJson: defaultStudentInputCommandsJson(),
          finishAction: "save",
        }).hint,
      }),
    );
    expect(html).toContain("data-session-assignment-panel");
    expect(html).toContain('data-session-assignment-open="true"');
    expect(html).toContain("data-session-assignment-toggle");
    expect(html).toContain("Addition");
    expect(html).toContain("2+2");
    expect(html).toContain("Write the steps you take.");
    expect(html).toContain("Submit tab");
    expect(html).toContain("Answer box");
    expect(html).toContain("Save");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("\u2014");
  });

  it("points authors at Answer box on Submit, and at the canvas when input is none", () => {
    const withBox = sessionAssignmentFinishFromCommands({
      commandsJson: defaultStudentInputCommandsJson(),
      finishAction: "end_session",
    });
    expect(withBox.answerBox).toBe(true);
    expect(withBox.hasSubmitTab).toBe(true);
    expect(withBox.hint).toContain("Answer box");
    expect(withBox.hint).toContain("End session");

    const none = sessionAssignmentFinishFromCommands({
      commandsJson: "",
      finishAction: "end_session",
    });
    expect(none.answerBox).toBe(false);
    expect(none.hint).toContain("Write your solution on the canvas");
    expect(none.hint).not.toContain("Answer box");
  });

  it("seeds a reference solve from the saved starting board", () => {
    const boardScene = scene([el("text", "t1", { text: "Start here" })]);
    const draft = emptyActivityEditorDraft({
      name: "Addition",
      problem: "What is 2+2?",
      board: {
        status: "saved",
        scene: boardScene,
        itemCount: 1,
        elapsedSeconds: 0,
        durationMinutes: null,
        updatedAt: "2026-12-30T00:00:00.000Z",
      },
    });
    const opened = activitySolveOpeningScene("reference", draft);
    expect(opened?.elements.some((item) => item.id === "t1")).toBe(true);
    expect(activitySolveOpeningScene("board", draft)?.elements.some((item) => item.id === "t1")).toBe(
      true,
    );
    expect(sessionAssignmentFromDraft(draft).title).toBe("Addition");
    expect(emptyActivityEditorDraft().commands).toContain("submit_answer");
    expect(commandsConfigHasSubmitTab(parsedCommandsFromJson(defaultStudentInputCommandsJson()))).toBe(
      true,
    );
    expect(commandsConfigHasSubmitTab(parsedCommandsFromJson(""))).toBe(false);
  });

  it("wires the assignment panel onto reference and user solve canvases", () => {
    const work = readFileSync(
      join(__dirname, "../../components/activity-editor/canvas-work-page.tsx"),
      "utf8",
    );
    const phases = readFileSync(
      join(__dirname, "../../components/verify-session/verify-session-phases.tsx"),
      "utf8",
    );
    const editor = readFileSync(
      join(__dirname, "../../components/activity-editor/activity-editor.tsx"),
      "utf8",
    );
    expect(work).toContain("AssignmentPanel");
    expect(work).toContain("activitySolveOpeningScene");
    expect(work).toContain("commandPreview");
    expect(phases).toContain("AssignmentPanel");
    expect(phases).toContain("sessionAssignmentFinishFromCommands");
    expect(editor).toContain("await persistPatch");
    expect(editor).toContain("window.open(href");
  });
});
