import { describe, expect, it } from "vitest";
import {
  ILE_CANVAS_DICTATE_AUTHOR,
  ILE_CANVAS_DICTATE_LABEL,
  ILE_CANVAS_DICTATE_RUN_LABEL,
  ILE_CANVAS_DICTATE_STOP_LABEL,
  advanceIleDictateCapture,
  appendIleDictatedTextToWorkCanvas,
  ileDictateCaptureText,
  noteIleDictateTranscript,
  startIleDictateCapture,
  syncIleDictatedTextOnWorkCanvas,
} from "@/lib/work-canvas/work-canvas-dictate";
import {
  BOARD_INSTRUCTION_NOTE_KEY,
  ileCanvasSlashBarOpen,
  ileCanvasSlashKeyOpensBar,
  ileWorkCanvasViewportCenter,
  convertToExcalidrawElements,
  ileWorkCanvasElementRect,
  ileWorkCanvasRectsOverlap,
} from "@/lib/work-canvas/work-canvas";
import {
  ILE_WORK_CANVAS_DICTATE_ACTION,
  IleWorkCanvasPowCollector,
  buildIleWorkCanvasActionUploadItem,
  buildIleWorkCanvasDictatePowEvent,
} from "@/lib/work-canvas/work-canvas-pow";

describe("canvas dictate capture", () => {
  it("keeps speech from before the click out of the note", () => {
    const capture = startIleDictateCapture("already said");
    expect(ileDictateCaptureText(capture)).toBe("");
    const next = noteIleDictateTranscript(capture, "already said and this is new");
    expect(ileDictateCaptureText(next)).toBe("and this is new");
  });

  it("replaces an interim correction instead of duplicating it", () => {
    let capture = startIleDictateCapture("");
    capture = noteIleDictateTranscript(capture, "hello world");
    capture = noteIleDictateTranscript(capture, "hello word");
    expect(ileDictateCaptureText(capture)).toBe("hello word");
  });

  it("appends the next utterance after the speech bar resets", () => {
    let capture = startIleDictateCapture("already said");
    capture = noteIleDictateTranscript(capture, "already said and more");
    capture = noteIleDictateTranscript(capture, "");
    capture = noteIleDictateTranscript(capture, "brand new sentence");
    expect(ileDictateCaptureText(capture)).toBe("and more brand new sentence");
  });

  it("returns nothing when dictate stops before any new speech", () => {
    const capture = noteIleDictateTranscript(startIleDictateCapture("already said"), "already said");
    expect(ileDictateCaptureText(capture)).toBe("");
  });
});

function dictateBodyText(
  scene: { elements: { id: string; originalText?: string; text?: string; customData?: Record<string, unknown> | null }[] },
  elementId: string | null,
) {
  return scene.elements.find((el) => el.id === elementId);
}

function dictateLabel(
  scene: { elements: { originalText?: string; text?: string; customData?: Record<string, unknown> | null }[] },
) {
  return scene.elements.find((el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "label");
}

describe("canvas dictate live text", () => {
  it("opens a Dictate note on start and fills the same card as speech arrives", () => {
    const opened = syncIleDictatedTextOnWorkCanvas(
      { elements: [], appState: {}, files: {} },
      "",
      null,
      { persistEmpty: true },
    );
    expect(opened.changed).toBe(true);
    expect(opened.elementId).toBeTruthy();
    expect(String(dictateLabel(opened.scene)?.originalText || dictateLabel(opened.scene)?.text || "")).toBe(
      "Dictate",
    );
    expect(String(dictateBodyText(opened.scene, opened.elementId)?.originalText || "")).toBe("");
    expect(opened.scene.elements.some((el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "body")).toBe(
      true,
    );

    let capture = startIleDictateCapture("already said");
    let live = advanceIleDictateCapture(capture, "already said hello");
    capture = live.capture;
    expect(live.text).toBe("hello");

    const first = syncIleDictatedTextOnWorkCanvas(opened.scene, live.text, opened.elementId, {
      persistEmpty: true,
    });
    expect(first.changed).toBe(true);
    expect(first.elementId).toBe(opened.elementId);
    expect(dictateBodyText(first.scene, first.elementId)?.originalText).toBe("hello");
    expect(dictateBodyText(first.scene, first.elementId)?.customData).toMatchObject({
      author: ILE_CANVAS_DICTATE_AUTHOR,
    });

    live = advanceIleDictateCapture(capture, "already said hello world");
    const second = syncIleDictatedTextOnWorkCanvas(first.scene, live.text, first.elementId, {
      persistEmpty: true,
    });
    expect(second.elementId).toBe(first.elementId);
    expect(dictateBodyText(second.scene, second.elementId)?.originalText).toBe("hello world");
    expect(dictateBodyText(second.scene, second.elementId)?.customData).not.toMatchObject({
      ileXaiTurn: true,
    });

    const same = syncIleDictatedTextOnWorkCanvas(second.scene, live.text, second.elementId, {
      persistEmpty: true,
    });
    expect(same.changed).toBe(false);
    expect(same.elementId).toBe(first.elementId);

    const closed = syncIleDictatedTextOnWorkCanvas(opened.scene, "", opened.elementId);
    expect(closed.elementId).toBeNull();
    expect(closed.scene.elements.some((el) => el.customData?.author === ILE_CANVAS_DICTATE_AUTHOR)).toBe(
      false,
    );
  });

  it("records the finished transcript as canvas dictate proof, not draw_text", () => {
    const placed = syncIleDictatedTextOnWorkCanvas(
      { elements: [], appState: {}, files: {} },
      "hello world",
      null,
    );
    const collector = new IleWorkCanvasPowCollector();
    collector.syncWithoutEmit(placed.scene);
    expect(collector.observeScene(placed.scene)).toEqual([]);

    const event = buildIleWorkCanvasDictatePowEvent({
      text: "hello world",
      elementId: placed.elementId,
    });
    expect(event?.toolAction).toBe(ILE_WORK_CANVAS_DICTATE_ACTION);
    expect(event?.toolAction).not.toBe("draw_text");
    expect(event?.metadata.prompt).toBe("hello world");
    expect(event?.metadata.element_ids).toEqual([placed.elementId]);
    expect(collector.dictate({ text: "  ", elementId: placed.elementId })).toEqual([]);
    const finished = collector.dictate({ text: "hello world", elementId: placed.elementId });
    expect(finished).toEqual([event]);
    const item = buildIleWorkCanvasActionUploadItem("session-1", finished[0]!, 40);
    expect(item?.toolAction).toBe("dictate");
    expect(JSON.parse(item!.payload).prompt).toBe("hello world");
    expect(buildIleWorkCanvasDictatePowEvent({ text: "   " })).toBeNull();
  });
});

describe("canvas dictate text element", () => {
  it("adds a Dictate Work note beside existing marks and leaves blank appends off the board", () => {
    const empty = appendIleDictatedTextToWorkCanvas({ elements: [], appState: {}, files: {} }, "  ");
    expect(empty.appended).toEqual([]);

    const obstacle = convertToExcalidrawElements([
      { type: "rectangle", x: 0, y: 0, width: 220, height: 80 },
    ])[0]!;
    const placed = appendIleDictatedTextToWorkCanvas(
      { elements: [obstacle], appState: {}, files: {} },
      "Dictated on the canvas",
    );
    const text = placed.appended.find((el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "text");
    const body = placed.appended.find((el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "body");
    expect(text?.type).toBe("text");
    expect(text?.originalText).toBe("Dictated on the canvas");
    expect(text?.customData).toMatchObject({ author: ILE_CANVAS_DICTATE_AUTHOR });
    expect(text?.customData).not.toMatchObject({ ileXaiTurn: true });
    expect(String(dictateLabel(placed.scene)?.originalText || dictateLabel(placed.scene)?.text || "")).toBe(
      "Dictate",
    );
    expect(placed.scene.elements.length).toBeGreaterThan(2);
    const textRect = ileWorkCanvasElementRect(body ?? text!);
    const obstacleRect = ileWorkCanvasElementRect(obstacle);
    expect(ileWorkCanvasRectsOverlap(textRect, obstacleRect)).toBe(false);
  });

  it("opens the Dictate note at the center of the current canvas view", () => {
    const appState = {
      width: 800,
      height: 600,
      zoom: { value: 1 },
      scrollX: 120,
      scrollY: -40,
      offsetLeft: 0,
      offsetTop: 0,
    };
    const placed = appendIleDictatedTextToWorkCanvas(
      { elements: [], appState, files: {} },
      "hello",
    );
    const header = placed.appended.find((el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "header");
    const body = placed.appended.find((el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "body");
    expect(header).toBeTruthy();
    expect(body).toBeTruthy();
    const centerX = header!.x + header!.width / 2;
    const centerY = (header!.y + body!.y + body!.height) / 2;
    const viewCenter = ileWorkCanvasViewportCenter(appState)!;
    expect(Math.abs(centerX - viewCenter.x)).toBeLessThan(1);
    expect(Math.abs(centerY - viewCenter.y)).toBeLessThan(1);
  });
});

describe("canvas dictate labels and slash", () => {
  it("keeps dictate labels and refuses slash without a selection", () => {
    expect(ILE_CANVAS_DICTATE_LABEL).toBe("dictate");
    expect(ILE_CANVAS_DICTATE_STOP_LABEL).toBe("stop");
    expect(ILE_CANVAS_DICTATE_RUN_LABEL).toBe("Do/run");
    expect(ileCanvasSlashBarOpen({ selectionActive: false, slashIntent: true })).toBe(false);
    expect(ileCanvasSlashKeyOpensBar({ key: "/", selectionActive: false })).toBe(false);
    expect(ileCanvasSlashKeyOpensBar({ key: "/", selectionActive: true })).toBe(true);
    expect(
      ileCanvasSlashKeyOpensBar({
        key: "/",
        selectionActive: true,
        typingInField: true,
      }),
    ).toBe(false);
    expect(ileCanvasSlashBarOpen({ selectionActive: true, slashIntent: true })).toBe(true);
  });
});
