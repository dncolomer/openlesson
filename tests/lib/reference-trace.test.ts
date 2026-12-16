import { describe, expect, it } from "vitest";
import {
  parseProfessorPathRaw,
  professorPathRawFromCanvas,
} from "@/lib/activity-editor/reference-trace";
import {
  convertToExcalidrawElements,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";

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

describe("professor reference Path raw", () => {
  it("omits raw when the canvas was skipped", () => {
    expect(professorPathRawFromCanvas({ title: "Bayes", scene: null })).toBeNull();
    expect(parseProfessorPathRaw("")).toBeNull();
    expect(parseProfessorPathRaw("{}")).toBeNull();
  });

  it("builds recoverable Path raw from a canvas snapshot", () => {
    const raw = professorPathRawFromCanvas({
      title: "Medical test Bayes",
      scene: scene([el("arrow", "a1"), el("text", "t1", { text: "PPV" })]),
    });
    expect(raw).toBeTruthy();
    expect(raw?.genModel.rootId).toBe("root");
    expect(raw?.genModel.chapterTitle).toBe("Medical test Bayes");
    expect(raw?.pow.some((row) => row.tool_action === "canvas_document")).toBe(true);
    expect(parseProfessorPathRaw(JSON.stringify(raw))?.genModel.rootId).toBe("root");
  });

  it("includes a live TAP action stream when one was recorded", () => {
    const raw = professorPathRawFromCanvas({
      title: "Medical test Bayes",
      scene: scene([el("text", "t1", { text: "PPV" })]),
      actions: [
        {
          toolName: "canvas",
          toolAction: "draw_text",
          metadata: { via: "excalidraw", element_ids: ["t1"] },
        },
      ],
    });
    expect(raw?.pow.some((row) => row.tool_action === "draw_text")).toBe(true);
    expect(raw?.pow.some((row) => row.tool_action === "canvas_document")).toBe(true);
  });
});
