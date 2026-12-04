/**
 * Shared Work-canvas PoW: scene-diff classifier + TAP Learning/TAP upload builders.
 * Drives shipped classify / ask / collector / builder functions — no reimplementation.
 */
import { describe, expect, it } from "vitest";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readUnsysCanvasSurface } from "../helpers/surface-source";
import {
  convertToExcalidrawElements,
  emptyIleWorkCanvasScene,
  ILE_WORK_CANVAS_COMMANDS,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";
import {
  buildIleWorkCanvasActionUploadItem,
  buildIleWorkCanvasAskPowEvent,
  buildIleWorkCanvasCommandPowEvent,
  classifyIleWorkCanvasSceneDiff,
  IleWorkCanvasPowCollector,
  ileWorkCanvasElementContentFingerprint,
  snapshotIleWorkCanvasPowScene,
  ILE_WORK_CANVAS_COMMAND_POW_IDS,
  ILE_WORK_CANVAS_POW_ACTIONS,
  ILE_WORK_CANVAS_RETIRED_COMMAND_POW_IDS,
  ILE_WORK_CANVAS_POW_TOOL_NAME,
  mapExcalidrawToolToCanvasPow,
  shouldLogIleSidebarToolSwitch,
  type IleWorkCanvasPowEvent,
} from "@/lib/work-canvas/work-canvas-pow";
import {
  buildIleCanvasUploadItem,
  buildIleExcalidrawToolUploadItem,
  buildIleNotebookUploadItem,
  buildIleToolEventUploadItem,
} from "@/lib/session-realtime-pow";
import {
  buildTapCanvasSnapshotUploadItem,
  buildTapExcalidrawToolUploadItem,
  buildTapWorkCanvasActionUploadItem,
  buildTapWorkCanvasCommandPowEvent,
  buildTapWorkCanvasPowPostBody,
  classifyTapWorkCanvasSceneDiff,
} from "@/lib/verify-session/verify-session-canvas";
import { tmpdir } from "node:os";
import { ILE_SPEECH_TOOL_NAME, ILE_TRACE_TOOL_NAME } from "@/lib/session-thought-traces";
import { TAP_SPEECH_TOOL_NAME } from "@/lib/verify-session/verify-session-speech-pow";
import { TAP_TRACE_TOOL_NAME } from "@/lib/verify-session/verify-session-traces";
import { POW_MODEL_VERSION } from "@/lib/pow-api/proof-of-work";

const ROOT = join(__dirname, "../..");
const SCRATCH =
  process.env.GROK_GOAL_SCRATCH ||
  join(tmpdir(), "openlesson-scratch", "grok-goal-3133c6a14ea7/implementer");

function writeScratch(name: string, body: string) {
  mkdirSync(SCRATCH, { recursive: true });
  writeFileSync(join(SCRATCH, name), body, "utf8");
}

function _read(rel: string) {
  if (rel === "components/ExcalidrawCanvas.tsx") return readUnsysCanvasSurface();
  const path = join(ROOT, rel);
  expect(existsSync(path), `missing ${rel}`).toBe(true);
  return readFileSync(path, "utf8");
}

function el(
  type: string,
  id: string,
  extra: Record<string, unknown> = {},
): IleWorkCanvasElement {
  const [converted] = convertToExcalidrawElements(
    [{ type, id, x: 40, y: 40, width: 80, height: 60, text: String(extra.text || id), ...extra }],
    { regenerateIds: false },
  );
  expect(converted, `missing converted ${type}:${id}`).toBeTruthy();
  return { ...converted, ...extra, id, type } as IleWorkCanvasElement;
}

function scene(
  elements: IleWorkCanvasElement[],
  appState: Record<string, unknown> = {},
): IleWorkCanvasScene {
  return {
    elements,
    appState: { zoom: { value: 1 }, scrollX: 0, scrollY: 0, ...appState },
    files: {},
  };
}

function actionsOf(events: IleWorkCanvasPowEvent[]): string[] {
  return events.map((event) => `${event.toolName}/${event.toolAction}`);
}

describe("Work-canvas scene-diff PoW (shipped classifier)", () => {
  it("emits distinct actions for draw tools, delete, move, rotate, multi-select, asks, and repeats", () => {
    const empty = emptyIleWorkCanvasScene();
    const drawTypes = [
      "text",
      "freedraw",
      "rectangle",
      "diamond",
      "ellipse",
      "arrow",
      "line",
      "image",
      "frame",
    ] as const;
    const createdActions: string[] = [];
    for (const type of drawTypes) {
      const drawn = classifyIleWorkCanvasSceneDiff(empty, scene([el(type, `new-${type}`)]));
      expect(drawn).toHaveLength(1);
      expect(drawn[0].toolName).toBe(ILE_WORK_CANVAS_POW_TOOL_NAME);
      expect(drawn[0].toolAction).toBe(`draw_${type}`);
      createdActions.push(drawn[0].toolAction);
    }
    expect(new Set(createdActions).size).toBe(drawTypes.length);

    const written = classifyIleWorkCanvasSceneDiff(
      empty,
      scene([el("text", "note-1", { text: "epsilon > 0" })]),
    );
    expect(written[0].toolAction).toBe("draw_text");
    expect(written[0].metadata.text).toBe("epsilon > 0");
    const writtenUpload = buildIleWorkCanvasActionUploadItem("session-1", written[0], 40);
    const writtenPayload = JSON.parse(writtenUpload!.payload) as {
      payload?: string;
      text?: string;
      element_ids?: string[];
    };
    expect(writtenPayload.payload).toBe("epsilon > 0");
    expect(writtenPayload.text).toBe("epsilon > 0");
    expect(writtenPayload.element_ids).toEqual(["note-1"]);

    const rect = el("rectangle", "r1", { x: 10, y: 10 });
    const before = scene([rect]);
    const deleted = classifyIleWorkCanvasSceneDiff(before, scene([]));
    expect(actionsOf(deleted)).toEqual(["canvas/delete"]);

    const erased = classifyIleWorkCanvasSceneDiff(
      before,
      scene([], { activeTool: { type: "eraser" } }),
    );
    expect(actionsOf(erased)).toEqual(["canvas/erase"]);
    expect(erased[0].toolAction).not.toBe(deleted[0].toolAction);

    const moved = classifyIleWorkCanvasSceneDiff(
      before,
      scene([{ ...rect, x: 120, y: 80 }]),
    );
    expect(actionsOf(moved)).toEqual(["canvas/move"]);
    expect(moved[0].metadata.element_ids).toEqual(["r1"]);

    const rotated = classifyIleWorkCanvasSceneDiff(
      before,
      scene([{ ...rect, angle: 1.2 }]),
    );
    expect(actionsOf(rotated)).toEqual(["canvas/rotate"]);

    const two = scene([el("rectangle", "a"), el("ellipse", "b")], {
      selectedElementIds: { a: true, b: true },
    });
    const multi = classifyIleWorkCanvasSceneDiff(
      scene([el("rectangle", "a"), el("ellipse", "b")]),
      two,
    );
    expect(actionsOf(multi)).toEqual(["canvas/multi_select"]);
    expect(multi[0].metadata.count).toBe(2);

    const movedSet = classifyIleWorkCanvasSceneDiff(
      two,
      scene(
        [
          { ...el("rectangle", "a"), x: 200 },
          { ...el("ellipse", "b"), x: 260 },
        ],
        { selectedElementIds: { a: true, b: true } },
      ),
    );
    expect(actionsOf(movedSet)).toEqual(["canvas/move"]);
    expect(movedSet[0].metadata.multi).toBe(true);
    expect(movedSet[0].metadata.count).toBe(2);

    const expand = buildIleWorkCanvasAskPowEvent("expand_more", {
      prompt: "Why this node?",
      selectedElements: [el("text", "sel", { text: "heap parent" })],
    });
    expect(expand?.toolName).toBe("canvas");
    expect(expand?.toolAction).toBe("expand_more");
    expect(expand?.metadata.prompt).toBe("Why this node?");

    const board = buildIleWorkCanvasAskPowEvent("board_prompt", {
      prompt: "Put the first swap on the canvas",
    });
    expect(board?.toolAction).toBe("board_prompt");
    expect(board?.metadata.prompt).toContain("first swap");

    const secondDelete = classifyIleWorkCanvasSceneDiff(
      scene([el("rectangle", "gone")]),
      scene([]),
    );
    expect(actionsOf(deleted)).toEqual(actionsOf(secondDelete));
    expect(secondDelete).toHaveLength(1);

    const collector = new IleWorkCanvasPowCollector();
    collector.reset(before);
    expect(
      collector.observeScene(scene([{ ...rect, x: 50, y: 10 }]), { gestureBusy: true }),
    ).toEqual([]);
    const gesture = collector.observeScene(scene([{ ...rect, x: 180, y: 90 }]), {
      gestureBusy: false,
    });
    expect(actionsOf(gesture)).toEqual(["canvas/move"]);
    const again = collector.observeScene(scene([{ ...rect, x: 10, y: 220 }]), {
      gestureBusy: false,
    });
    expect(actionsOf(again)).toEqual(["canvas/move"]);

    const distinct = new Set([
      ...createdActions,
      "erase",
      "delete",
      "move",
      "rotate",
      "multi_select",
      "pan",
      "zoom",
      "hover",
      "paste",
      "undo",
      "redo",
      "keystroke_cadence",
      "window_focus",
      "window_blur",
      "visibility_change",
      "behavior_batch",
      "expand_more",
      "board_prompt",
      "dictate",
      ...ILE_WORK_CANVAS_COMMAND_POW_IDS,
      ...ILE_WORK_CANVAS_RETIRED_COMMAND_POW_IDS,
    ]);
    expect(distinct.size).toBe(ILE_WORK_CANVAS_POW_ACTIONS.length);
    expect([...ILE_WORK_CANVAS_COMMAND_POW_IDS]).toEqual(
      ILE_WORK_CANVAS_COMMANDS.map((command) => command.id),
    );

    writeScratch(
      "canvas-pow-actions.log",
      [
        `draws=${createdActions.join(",")}`,
        `delete=${deleted[0].toolAction}`,
        `erase=${erased[0].toolAction}`,
        `move=${moved[0].toolAction}`,
        `rotate=${rotated[0].toolAction}`,
        `multi=${multi[0].toolAction}`,
        `expand=${expand?.toolAction}`,
        `board=${board?.toolAction}`,
        `gestureMoves=${actionsOf(gesture).concat(actionsOf(again)).join(",")}`,
      ].join("\n") + "\n",
    );
  });

  it("emits pan, zoom, and hover, and still ignores retired tools and empty mount wipes", () => {
    const rect = el("rectangle", "keep");
    const base = scene([rect], { zoom: { value: 1 }, scrollX: 0, scrollY: 0 });
    const zoomed = classifyIleWorkCanvasSceneDiff(
      base,
      scene([rect], { zoom: { value: 2.4 }, scrollX: 80, scrollY: -40 }),
    );
    expect(actionsOf(zoomed)).toEqual(["canvas/zoom"]);
    expect(zoomed[0].metadata.zoom).toBe(2.4);
    expect(zoomed[0].metadata.prompt).toBe("2.40");

    const panned = classifyIleWorkCanvasSceneDiff(
      base,
      scene([rect], { zoom: { value: 1 }, scrollX: 80, scrollY: -40 }),
    );
    expect(actionsOf(panned)).toEqual(["canvas/pan"]);
    expect(panned[0].metadata.dx).toBe(80);
    expect(panned[0].metadata.dy).toBe(-40);

    const hovered = classifyIleWorkCanvasSceneDiff(
      base,
      scene([rect], { hoveredElementIds: { keep: true } }),
    );
    expect(actionsOf(hovered)).toEqual(["canvas/hover"]);
    expect(hovered[0].metadata.hovered_ids).toEqual(["keep"]);
    expect(hovered[0].metadata.prompt).toBe("keep");

    const left = classifyIleWorkCanvasSceneDiff(
      scene([rect], { hoveredElementIds: { keep: true } }),
      scene([rect], { hoveredElementIds: {} }),
    );
    expect(actionsOf(left)).toEqual(["canvas/hover"]);
    expect(left[0].metadata.prompt).toBe("none");

    expect(ileWorkCanvasElementContentFingerprint(base)).toBe(
      ileWorkCanvasElementContentFingerprint(
        scene([rect], { zoom: { value: 8 }, scrollX: 999, scrollY: 999 }),
      ),
    );

    expect(classifyIleWorkCanvasSceneDiff(base, scene([rect], { activeTool: "notebook" }))).toEqual([]);
    expect(buildIleWorkCanvasActionUploadItem("s", { toolName: "notebook", toolAction: "notebook_edit" })).toBeNull();
    expect(buildIleWorkCanvasActionUploadItem("s", { toolName: "grokipedia", toolAction: "open" })).toBeNull();
    expect(buildIleWorkCanvasActionUploadItem("s", { toolName: "dantes", toolAction: "open" })).toBeNull();
    expect(buildIleExcalidrawToolUploadItem("s", { activeTool: "notebook" })).toBeNull();
    expect(buildIleNotebookUploadItem("s", "notes").toolName).toBe("notebook");

    const collector = new IleWorkCanvasPowCollector();
    collector.reset(base);
    expect(collector.observeScene(emptyIleWorkCanvasScene())).toEqual([]);

    expect(shouldLogIleSidebarToolSwitch("canvas")).toBe(false);
    expect(shouldLogIleSidebarToolSwitch("notebook")).toBe(false);
    expect(shouldLogIleSidebarToolSwitch("grokipedia")).toBe(false);
    expect(shouldLogIleSidebarToolSwitch("dantes")).toBe(false);
    expect(shouldLogIleSidebarToolSwitch("chapters")).toBe(true);
  });

  it("collector emits last-element delete and eraser-clear, not only mount-empty", () => {
    const liveRect = el("rectangle", "last");
    const liveBoard = scene([liveRect]);
    const collector = new IleWorkCanvasPowCollector();

    collector.reset(liveBoard);
    expect(collector.observeScene(emptyIleWorkCanvasScene())).toEqual([]);

    collector.reset(liveBoard);
    const lastDeleted = collector.observeScene(scene([{ ...liveRect, isDeleted: true }]));
    expect(actionsOf(lastDeleted)).toEqual(["canvas/delete"]);
    expect(lastDeleted[0].metadata.element_ids).toEqual(["last"]);
    const deleteUpload = buildIleWorkCanvasActionUploadItem("session-1", lastDeleted[0], 11);
    const tapDeleteUpload = buildTapWorkCanvasActionUploadItem("session-1", lastDeleted[0], 11);
    expect(deleteUpload?.toolName).toBe("canvas");
    expect(deleteUpload?.toolAction).toBe("delete");
    expect(JSON.parse(deleteUpload!.payload).action).toBe("delete");
    expect(tapDeleteUpload?.toolName).toBe(deleteUpload?.toolName);
    expect(tapDeleteUpload?.toolAction).toBe(deleteUpload?.toolAction);

    collector.reset(liveBoard);
    const lastErased = collector.observeScene(
      scene([{ ...liveRect, isDeleted: true }], { activeTool: { type: "eraser" } }),
    );
    expect(actionsOf(lastErased)).toEqual(["canvas/erase"]);
    const eraseUpload = buildIleWorkCanvasActionUploadItem("session-1", lastErased[0], 12);
    expect(eraseUpload?.toolAction).toBe("erase");
    expect(JSON.parse(eraseUpload!.payload).action).toBe("erase");
    expect(buildTapWorkCanvasActionUploadItem("session-1", lastErased[0], 12)?.toolAction).toBe(
      eraseUpload?.toolAction,
    );
  });

  it("snapshots PoW baselines so in-place Excalidraw mutation still classifies, and skips clone while the pointer is down", () => {
    const rect = el("rectangle", "live", { x: 10, y: 10 });
    const live = scene([rect], { files: { blob: { dataURL: "data:image/png;base64,AAA" } } });
    const snap = snapshotIleWorkCanvasPowScene(live);
    expect(snap.files).toEqual({});
    rect.x = 200;
    expect(snap.elements[0].x).toBe(10);

    const collector = new IleWorkCanvasPowCollector();
    rect.x = 10;
    collector.reset(live);
    expect(collector.observeScene(live, { gestureBusy: true })).toEqual([]);
    rect.x = 240;
    expect(collector.observeScene(live, { gestureBusy: true })).toEqual([]);
    const moved = collector.observeScene(live, { gestureBusy: false });
    expect(actionsOf(moved)).toEqual(["canvas/move"]);
    expect(moved[0].metadata.element_ids).toEqual(["live"]);

    const again = el("rectangle", "again", { x: 4, y: 4 });
    const board = scene([again]);
    collector.reset(board);
    again.x = 90;
    expect(actionsOf(collector.observeScene(board))).toEqual(["canvas/move"]);
  });

  it("TAP Learning and TAP builders agree on the same classified events", () => {
    const rect = el("rectangle", "shared");
    const events = classifyIleWorkCanvasSceneDiff(emptyIleWorkCanvasScene(), scene([rect]));
    expect(events).toHaveLength(1);
    const tapEvents = classifyTapWorkCanvasSceneDiff(emptyIleWorkCanvasScene(), scene([rect]));
    expect(tapEvents).toEqual(events);

    const ile = buildIleWorkCanvasActionUploadItem("session-1", events[0], 99);
    const tap = buildTapWorkCanvasActionUploadItem("session-1", events[0], 99);
    expect(ile).not.toBeNull();
    expect(tap).not.toBeNull();
    expect(ile?.toolName).toBe(tap?.toolName);
    expect(ile?.toolAction).toBe(tap?.toolAction);
    expect(ile?.toolName).toBe("canvas");
    expect(ile?.toolAction).toBe("draw_rectangle");
    expect(JSON.parse(ile!.payload).action).toBe("draw_rectangle");
    expect(JSON.parse(tap!.payload).action).toBe("draw_rectangle");

    const ileAsk = buildIleWorkCanvasActionUploadItem(
      "session-1",
      buildIleWorkCanvasAskPowEvent("expand_more", { prompt: "Explain", selectedIds: ["shared"] })!,
      100,
    );
    const tapAsk = buildTapWorkCanvasActionUploadItem(
      "session-1",
      buildIleWorkCanvasAskPowEvent("expand_more", { prompt: "Explain", selectedIds: ["shared"] })!,
      100,
    );
    expect(ileAsk?.toolAction).toBe("expand_more");
    expect(tapAsk?.toolAction).toBe(ileAsk?.toolAction);
    expect(ileAsk?.toolName).toBe(tapAsk?.toolName);

    const mapped = buildTapExcalidrawToolUploadItem("session-1", { activeTool: "text", timestampMs: 1 });
    expect(mapped?.toolName).toBe("canvas");
    expect(mapped?.toolAction).toBe("draw_text");
  });

  it("keeps full prompt text on prompt rows and names each canvas command", () => {
    const longPrompt = `Keep every character of this canvas prompt. ${"detail ".repeat(40)}end.`;
    expect(longPrompt.length).toBeGreaterThan(160);
    expect(longPrompt.includes("…")).toBe(false);

    const selected = [el("text", "sel-1", { text: "heap parent" }), el("ellipse", "sel-2")];
    const collector = new IleWorkCanvasPowCollector();

    const board = collector.boardPrompt({ prompt: longPrompt });
    expect(board).toHaveLength(1);
    expect(board[0].toolName).toBe("canvas");
    expect(board[0].toolAction).toBe("board_prompt");
    expect(board[0].metadata.prompt).toBe(longPrompt);
    expect(board[0].metadata.command_id).toBeUndefined();
    const boardUpload = buildIleWorkCanvasActionUploadItem("session-1", board[0], 21);
    const boardPayload = JSON.parse(boardUpload!.payload) as {
      prompt?: string;
      action?: string;
      metadata?: { prompt?: string };
    };
    expect(boardUpload?.kind).toBe("tool");
    expect(boardPayload.action).toBe("board_prompt");
    expect(boardPayload.prompt).toBe(longPrompt);
    expect(boardPayload.metadata?.prompt).toBe(longPrompt);
    expect(boardUpload?.metadata?.prompt).toBe(longPrompt);

    const selection = collector.expandMore({
      prompt: longPrompt,
      selectedElements: selected,
    });
    expect(selection[0].toolAction).toBe("expand_more");
    expect(selection[0].metadata.prompt).toBe(longPrompt);
    expect(selection[0].metadata.element_ids).toEqual(["sel-1", "sel-2"]);
    expect(selection[0].metadata.element_types).toEqual(["text", "ellipse"]);
    expect(selection[0].metadata.count).toBe(2);
    expect(selection[0].metadata.command_id).toBeUndefined();
    const selectionUpload = buildIleWorkCanvasActionUploadItem("session-1", selection[0], 22);
    const selectionPayload = JSON.parse(selectionUpload!.payload) as {
      prompt?: string;
      element_ids?: string[];
      metadata?: { prompt?: string; element_ids?: string[] };
    };
    expect(selectionPayload.prompt).toBe(longPrompt);
    expect(selectionPayload.metadata?.prompt).toBe(longPrompt);
    expect(selectionPayload.element_ids).toEqual(["sel-1", "sel-2"]);
    const ileSelection = buildIleToolEventUploadItem("session-1", {
      toolName: selection[0].toolName,
      action: selection[0].toolAction,
      timestampMs: 22,
      metadata: selection[0].metadata,
    });
    expect(ileSelection.kind).toBe("tool");
    expect(ileSelection.toolName).toBe("canvas");
    expect(ileSelection.toolAction).toBe("expand_more");
    expect(ileSelection.metadata?.prompt).toBe(longPrompt);
    expect(JSON.parse(ileSelection.payload).metadata.prompt).toBe(longPrompt);

    const commandPrompts: Record<(typeof ILE_WORK_CANVAS_COMMAND_POW_IDS)[number], string> = {
      focus: "Focus",
      next: "Next",
      simplify: "Simplify",
      breakdown: "Subdivide",
      concepts: "Concepts",
      draw: "Do/run",
      refactor: "Refactor",
    };

    const catalogRows: string[] = [
      `stored_type=tool`,
      `pow_model=${POW_MODEL_VERSION}`,
    ];
    const drawTypes = [
      "text",
      "freedraw",
      "rectangle",
      "diamond",
      "ellipse",
      "arrow",
      "line",
      "image",
      "frame",
    ] as const;
    for (const type of drawTypes) {
      const drawn = classifyIleWorkCanvasSceneDiff(
        emptyIleWorkCanvasScene(),
        scene([el(type, `cat-${type}`)]),
      );
      expect(drawn[0].metadata.element_ids).toEqual([`cat-${type}`]);
      expect(drawn[0].metadata.element_types).toEqual([type]);
      expect(drawn[0].metadata.count).toBe(1);
      catalogRows.push(
        `${drawn[0].toolName}/${drawn[0].toolAction} element_ids=${drawn[0].metadata.element_ids} element_types=${drawn[0].metadata.element_types} count=${drawn[0].metadata.count}`,
      );
    }
    const rect = el("rectangle", "cat-rect", { x: 10, y: 10 });
    const before = scene([rect]);
    const deleted = classifyIleWorkCanvasSceneDiff(before, scene([]));
    const erased = classifyIleWorkCanvasSceneDiff(
      before,
      scene([], { activeTool: { type: "eraser" } }),
    );
    const moved = classifyIleWorkCanvasSceneDiff(before, scene([{ ...rect, x: 180, y: 40 }]));
    const rotated = classifyIleWorkCanvasSceneDiff(before, scene([{ ...rect, angle: 0.8 }]));
    const multi = classifyIleWorkCanvasSceneDiff(
      scene([el("rectangle", "a"), el("ellipse", "b")]),
      scene([el("rectangle", "a"), el("ellipse", "b")], {
        selectedElementIds: { a: true, b: true },
      }),
    );
    for (const event of [erased[0], deleted[0], moved[0], rotated[0], multi[0]]) {
      expect(event.toolName).toBe("canvas");
      expect(event.metadata.element_ids).toBeTruthy();
      expect(event.metadata.count).toBeGreaterThan(0);
      catalogRows.push(`${event.toolName}/${event.toolAction}`);
    }
    const zoomed = classifyIleWorkCanvasSceneDiff(
      before,
      scene([rect], { zoom: { value: 3 }, scrollX: 40, scrollY: -12 }),
    );
    expect(actionsOf(zoomed)).toEqual(["canvas/zoom"]);
    catalogRows.push(`canvas/zoom prompt=${zoomed[0].metadata.prompt}`);
    const panned = classifyIleWorkCanvasSceneDiff(
      before,
      scene([rect], { zoom: { value: 1 }, scrollX: 40, scrollY: -12 }),
    );
    expect(actionsOf(panned)).toEqual(["canvas/pan"]);
    catalogRows.push(`canvas/pan prompt=${panned[0].metadata.prompt}`);
    const hovered = classifyIleWorkCanvasSceneDiff(
      before,
      scene([rect], { hoveredElementIds: { "cat-rect": true } }),
    );
    expect(actionsOf(hovered)).toEqual(["canvas/hover"]);
    catalogRows.push(`canvas/hover prompt=${hovered[0].metadata.prompt}`);
    catalogRows.push(`canvas/board_prompt prompt=${longPrompt}`);
    catalogRows.push(`canvas/expand_more prompt=${longPrompt} element_ids=sel-1,sel-2`);

    for (const commandId of ILE_WORK_CANVAS_COMMAND_POW_IDS) {
      const prompt = commandPrompts[commandId];
      const events = collector.command(commandId, {
        prompt,
        selectedElements: selected,
      });
      expect(events).toHaveLength(1);
      expect(events[0].toolName).toBe("canvas");
      expect(events[0].toolAction).toBe(commandId);
      expect(events[0].toolAction).not.toBe("expand_more");
      expect(events[0].metadata.command_id).toBe(commandId);
      expect(events[0].metadata.prompt).toBe(prompt);
      expect(events[0].metadata.element_ids).toEqual(["sel-1", "sel-2"]);
      const ileItem = buildIleWorkCanvasActionUploadItem("session-1", events[0], 30);
      const tapItem = buildTapWorkCanvasActionUploadItem("session-1", events[0], 30);
      const tapEvent = buildTapWorkCanvasCommandPowEvent(commandId, {
        prompt,
        selectedIds: ["sel-1", "sel-2"],
      });
      expect(tapEvent?.toolAction).toBe(commandId);
      expect(ileItem?.toolAction).toBe(commandId);
      expect(tapItem?.toolAction).toBe(commandId);
      expect(ileItem?.kind).toBe("tool");
      const ileParsed = JSON.parse(ileItem!.payload) as {
        prompt?: string;
        command_id?: string;
        element_ids?: string[];
        action?: string;
        metadata?: { prompt?: string; command_id?: string; element_ids?: string[] };
      };
      expect(ileParsed.action).toBe(commandId);
      expect(ileParsed.prompt).toBe(prompt);
      expect(ileParsed.command_id).toBe(commandId);
      expect(ileParsed.element_ids).toEqual(["sel-1", "sel-2"]);
      expect(ileParsed.metadata?.prompt).toBe(prompt);
      expect(ileItem?.metadata?.prompt).toBe(prompt);
      const tapParsed = JSON.parse(tapItem!.payload) as { prompt?: string; command_id?: string };
      expect(tapParsed.prompt).toBe(prompt);
      expect(tapParsed.command_id).toBe(commandId);
      const post = buildTapWorkCanvasPowPostBody({
        tapSessionId: "session-1",
        item: tapItem!,
      });
      expect(post.tool_name).toBe("canvas");
      expect(post.tool_action).toBe(commandId);
      expect(post.metadata?.prompt).toBe(prompt);
      expect(post.metadata?.element_ids).toEqual(["sel-1", "sel-2"]);
      expect(post.metadata?.command_id).toBe(commandId);
      const posted = JSON.parse(Buffer.from(post.payload, "base64").toString("utf8")) as {
        prompt?: string;
        metadata?: { prompt?: string };
      };
      expect(posted.prompt).toBe(prompt);
      expect(posted.metadata?.prompt).toBe(prompt);
      const ileEvidence = buildIleToolEventUploadItem("session-1", {
        toolName: events[0].toolName,
        action: events[0].toolAction,
        timestampMs: 30,
        metadata: events[0].metadata,
      });
      expect(ileEvidence.toolAction).toBe(commandId);
      expect(ileEvidence.metadata?.prompt).toBe(prompt);
      expect(ileEvidence.metadata?.command_id).toBe(commandId);
      expect(JSON.parse(ileEvidence.payload).metadata.prompt).toBe(prompt);
      catalogRows.push(
        `canvas/${commandId} command_id=${commandId} prompt=${prompt} element_ids=sel-1,sel-2`,
      );
    }

    const longCommand = buildIleWorkCanvasCommandPowEvent("draw", {
      prompt: longPrompt,
      selectedIds: ["sel-1", "sel-2"],
    });
    expect(longCommand?.metadata.prompt).toBe(longPrompt);
    const longCommandUpload = buildIleWorkCanvasActionUploadItem("session-1", longCommand!, 31);
    expect(JSON.parse(longCommandUpload!.payload).prompt).toBe(longPrompt);
    expect(longCommandUpload?.metadata?.prompt).toBe(longPrompt);
    expect(JSON.parse(longCommandUpload!.payload).metadata.prompt).toBe(longPrompt);

    const freeAsk = buildIleWorkCanvasAskPowEvent("expand_more", {
      prompt: "Check",
      selectedIds: ["sel-1"],
    });
    const draw = buildIleWorkCanvasCommandPowEvent("draw", {
      prompt: "Do/run",
      selectedIds: ["sel-1"],
    });
    expect(freeAsk?.toolAction).toBe("expand_more");
    expect(draw?.toolAction).toBe("draw");
    expect(draw?.toolAction).not.toBe(freeAsk?.toolAction);
    expect(draw?.metadata.command_id).toBe("draw");
    expect(freeAsk?.metadata.command_id).toBeUndefined();
    expect(buildIleWorkCanvasCommandPowEvent("not-a-command", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("ask", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("define", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("answer", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("check", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("declutter", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("rephrase", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("join", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("elaborate", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("selective-compression", { prompt: "x" })).toBeNull();
    expect(buildIleWorkCanvasCommandPowEvent("clear-overlaps", { prompt: "x" })).toBeNull();
    const retiredCompress = buildIleWorkCanvasActionUploadItem(
      "session-1",
      {
        toolName: "canvas",
        toolAction: "selective-compression",
        metadata: { command_id: "selective-compression", prompt: "old summary" },
      },
      33,
    );
    expect(retiredCompress?.toolAction).toBe("selective-compression");
    const retired = buildIleWorkCanvasActionUploadItem(
      "session-1",
      { toolName: "canvas", toolAction: "ask", metadata: { command_id: "ask", prompt: "old question" } },
      32,
    );
    expect(retired?.toolAction).toBe("ask");

    const voiceAndSpeech = [
      ILE_TRACE_TOOL_NAME,
      TAP_TRACE_TOOL_NAME,
      ILE_SPEECH_TOOL_NAME,
      TAP_SPEECH_TOOL_NAME,
      "thought_send",
    ];
    for (const name of voiceAndSpeech) {
      expect(ILE_WORK_CANVAS_POW_ACTIONS).not.toContain(name);
      expect(ILE_WORK_CANVAS_POW_TOOL_NAME).not.toBe(name);
      expect(mapExcalidrawToolToCanvasPow({ action: name })).toBeNull();
      expect(mapExcalidrawToolToCanvasPow({ activeTool: name })).toBeNull();
    }
    catalogRows.push(`voice=${ILE_TRACE_TOOL_NAME}`);
    catalogRows.push(`voice=${TAP_TRACE_TOOL_NAME}`);
    catalogRows.push(`speech=${ILE_SPEECH_TOOL_NAME}`);
    catalogRows.push(`speech=${TAP_SPEECH_TOOL_NAME}`);
    catalogRows.push("thought_action=thought_send");
    catalogRows.push(`canvas_action_set_excludes=${voiceAndSpeech.join(",")}`);
    const snapshot = buildTapCanvasSnapshotUploadItem("session-1", "{}", 1);
    const ileSnapshot = buildIleCanvasUploadItem("session-1", "{}", 1);
    expect(snapshot.toolName).toBe(ileSnapshot.toolName);
    expect(snapshot.toolAction).toBe(ileSnapshot.toolAction);
    expect(snapshot.kind).toBe("tool");
    catalogRows.push(`snapshot=${snapshot.toolName}/${snapshot.toolAction}`);

    writeScratch("canvas-pow-report.log", catalogRows.join("\n") + "\n");
  });
});
