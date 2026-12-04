import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { UnsysCanvasEventCollector } from "unsys-canvas/core";
import {
  convertToExcalidrawElements,
  emptyIleWorkCanvasScene,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";
import {
  IleWorkCanvasPowCollector,
  type IleWorkCanvasPowEvent,
} from "@/lib/work-canvas/work-canvas-pow";
import { parseUnsysCanvasSwitch } from "@/lib/unsys-canvas/unsys-canvas-switch";
import { sessionSidebarStyleToUnsysCanvasStyle } from "@/lib/unsys-canvas/unsys-canvas-style";
import { unsysCanvasInitialScene } from "@/lib/unsys-canvas/unsys-canvas-opening-scene";
import {
  UnsysCanvasPowAdapter,
  UNSYS_CANVAS_POW_EVENT_GAPS,
  applyUnsysCanvasEventToScene,
  unsysCanvasPowActionKinds,
} from "@/lib/unsys-canvas/unsys-canvas-pow-adapter";
import { unsysCanvasLearnOnlyHostCommands } from "@/lib/unsys-canvas/unsys-canvas-host-commands";
import { parseSessionSidebarStyle } from "@/lib/session-sidebar-style";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";

const ROOT = join(__dirname, "../..");

function read(rel: string) {
  const path = join(ROOT, rel);
  expect(existsSync(path), `missing ${rel}`).toBe(true);
  return readFileSync(path, "utf8");
}

function el(type: string, id: string, extra: Record<string, unknown> = {}): IleWorkCanvasElement {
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

function kinds(events: IleWorkCanvasPowEvent[]): string[] {
  return unsysCanvasPowActionKinds(events);
}

describe("Unsys Canvas switch", () => {
  it("is off unless the query flag is explicitly on", () => {
    expect(parseUnsysCanvasSwitch(undefined)).toBe(false);
    expect(parseUnsysCanvasSwitch("")).toBe(false);
    expect(parseUnsysCanvasSwitch({ identity: "ada" })).toBe(false);
    expect(parseUnsysCanvasSwitch("unsysCanvas=0")).toBe(false);
    expect(parseUnsysCanvasSwitch("unsysCanvas=1")).toBe(true);
    expect(parseUnsysCanvasSwitch("?unsys_canvas=true")).toBe(true);
    expect(parseUnsysCanvasSwitch({ unsysCanvas: "yes" })).toBe(true);
    expect(parseUnsysCanvasSwitch(new URLSearchParams("unsysCanvas=1"))).toBe(true);
  });
});

describe("SessionSidebarStyle → UnsysCanvas style", () => {
  it("copies tokens, wash image, and board chrome", () => {
    const style = parseSessionSidebarStyle({
      tokens: {
        background: "#112233",
        border: "rgba(1,2,3,0.4)",
        text: "#ffffff",
        muted: "#aabbcc",
        panel: "#010101",
        accent: "#445566",
        overlay: "rgba(0,0,0,0.5)",
      },
      backgroundImage: "https://example.com/still.png",
      canvas: {
        background: "#0a0c10",
        stroke: "#e8eaee",
        zenMode: false,
        gridMode: true,
      },
    });
    const mapped = sessionSidebarStyleToUnsysCanvasStyle(style);
    expect(mapped.tokens.background).toBe("#112233");
    expect(mapped.tokens.accent).toBe("#445566");
    expect(mapped.backgroundImage).toBe("https://example.com/still.png");
    expect(mapped.canvas.background).toBe("#0a0c10");
    expect(mapped.canvas.stroke).toBe("#e8eaee");
    expect(mapped.canvas.zenMode).toBe(false);
    expect(mapped.canvas.gridMode).toBe(true);
  });
});

describe("opening scene → initialScene", () => {
  it("loads a protocol opening_canvas_scene onto the Unsys Canvas initial scene", () => {
    const opening = scene([el("text", "open-1", { text: "Start here" })]);
    const parsed = parseFlowOpeningCanvasScene(opening);
    expect(parsed).not.toBeNull();
    const initial = unsysCanvasInitialScene(opening);
    expect(initial?.elements.some((item) => item.id === "open-1")).toBe(true);
    expect(String(initial?.elements.find((item) => item.id === "open-1")?.text || "")).toContain(
      "Start here",
    );
  });
});

describe("Unsys Canvas PoW parity", () => {
  it("matches in-repo action kinds for draw, move, delete, pan, zoom, commands, dictate, and laser", () => {
    const empty = emptyIleWorkCanvasScene();
    const rect = el("rectangle", "r1");
    const drawn = scene([rect]);
    const moved = scene([{ ...rect, x: 120, y: 80 }]);
    const deleted = scene([{ ...rect, x: 120, y: 80, isDeleted: true }]);
    const panned = scene([rect], { scrollX: 40, scrollY: -12, zoom: { value: 1 } });
    const zoomed = scene([rect], { scrollX: 40, scrollY: -12, zoom: { value: 1.4 } });

    const old = new IleWorkCanvasPowCollector();
    old.reset(empty);
    const oldKinds: string[] = [];
    oldKinds.push(...kinds(old.observeScene(drawn)));
    oldKinds.push(...kinds(old.observeScene(moved)));
    oldKinds.push(...kinds(old.observeScene(deleted)));
    old.reset(drawn);
    oldKinds.push(...kinds(old.observeScene(panned)));
    oldKinds.push(...kinds(old.observeScene(zoomed)));
    oldKinds.push(...kinds(old.command("simplify", { prompt: "Simplify", selectedElements: [rect] })));
    oldKinds.push(...kinds(old.command("focus", { prompt: "Focus", selectedIds: ["note-1"] })));
    oldKinds.push(...kinds(old.dictate({ text: "spoken line", elementId: "d1" })));
    oldKinds.push(...kinds(old.command("concepts", { prompt: "Concepts", selectedElements: [rect] })));

    const raw = new UnsysCanvasEventCollector();
    const adapter = new UnsysCanvasPowAdapter();
    raw.reset(empty);
    adapter.reset(empty);
    const nextKinds: string[] = [];
    nextKinds.push(...kinds(adapter.ingest(raw.observeScene(drawn))));
    nextKinds.push(...kinds(adapter.ingest(raw.observeScene(moved))));
    nextKinds.push(...kinds(adapter.ingest(raw.observeScene(deleted))));
    raw.reset(drawn);
    adapter.reset(drawn);
    nextKinds.push(...kinds(adapter.ingest(raw.observeScene(panned))));
    nextKinds.push(...kinds(adapter.ingest(raw.observeScene(zoomed))));
    nextKinds.push(
      ...kinds(adapter.ingest(raw.command("simplify", { prompt: "Simplify", selectedElements: [rect] }))),
    );
    nextKinds.push(
      ...kinds(adapter.ingest(raw.command("focus", { prompt: "Focus", selectedIds: ["note-1"] }))),
    );
    nextKinds.push(
      ...kinds(adapter.ingest(raw.dictate({ text: "spoken line", elementId: "d1" }))),
    );
    nextKinds.push(
      ...kinds(
        adapter.ingest(
          raw.laser({ id: "concepts", prompt: "Concepts", selectedElements: [rect] }),
        ),
      ),
    );

    expect(oldKinds).toEqual([
      "draw_rectangle",
      "move",
      "delete",
      "pan",
      "zoom",
      "simplify",
      "focus",
      "dictate",
      "concepts",
    ]);
    expect(nextKinds).toEqual(oldKinds);
  });

  it("maps undo/redo from the package feed", () => {
    const adapter = new UnsysCanvasPowAdapter();
    adapter.reset(emptyIleWorkCanvasScene());
    const raw = new UnsysCanvasEventCollector();
    expect(kinds(adapter.ingest(raw.history("undo")))).toEqual(["undo"]);
    expect(kinds(adapter.ingest(raw.history("redo")))).toEqual(["redo"]);
  });

  it("applies viewport events onto a reconstructed scene", () => {
    const start = emptyIleWorkCanvasScene();
    const next = applyUnsysCanvasEventToScene(start, {
      seq: 1,
      ts: 1,
      type: "viewport:changed",
      payload: { from: { zoom: 1, scrollX: 0, scrollY: 0 }, to: { zoom: 2, scrollX: 10, scrollY: 4 } },
    });
    expect((next.appState.zoom as { value?: number })?.value ?? next.appState.zoom).toBe(2);
  });

  it("registers Learn-only Focus and Next as host commands", () => {
    const commands = unsysCanvasLearnOnlyHostCommands({
      model: () => null,
      applyScene: () => {},
    });
    expect(commands.map((command) => command.id)).toEqual(["focus", "next"]);
    expect(UNSYS_CANVAS_POW_EVENT_GAPS.length).toBeGreaterThan(0);
  });
});

describe("Unsys Canvas host wiring", () => {
  it("mounts behind the switch on verify and authoring preview, and keeps the in-repo board", () => {
    const phases = read("components/verify-session/verify-session-phases.tsx");
    expect(phases).toContain("useUnsysCanvasSwitch");
    expect(phases).toContain("UnsysCanvasHost");
    expect(phases).toContain("onAsk={handleAskSelected}");
    expect(phases).toContain("onAskSelected={handleAskSelected}");
    expect(phases).toContain("onCanvasPowActions={handleCanvasPowActions}");
    expect(phases).toContain("<WorkCanvas");
    const frame = read("components/verification-interface-frame.tsx");
    expect(frame).toContain("UnsysCanvasHost");
    expect(frame).toContain("LiveExcalidrawCanvas");
    const host = read("components/unsys-canvas/unsys-canvas-host.tsx");
    expect(host).toContain('from "unsys-canvas"');
    expect(host).toContain("unsys-canvas/styles.css");
    expect(host).toContain("onEvent={handleEvents}");
    expect(host).toContain("publishRef.current(events)");
    expect(host).toContain("sessionSidebarStyleToUnsysCanvasStyle");
    expect(host).toContain("unsysCanvasLearnOnlyHostCommands");
    expect(host).toContain("SessionPowLogOverlay");
    expect(host).toContain("UnsysCanvasDataSlot");
    expect(host).toContain("SESSION_DATA_CARD_REM");
    expect(host).toContain('data-unsys-canvas-data-frame=""');
    const globals = read("app/globals.css");
    expect(globals).toContain("./unsys-canvas-sidebar.css");
    const rail = read("app/unsys-canvas-sidebar.css");
    expect(rail).toContain("[data-unsys-canvas-sidebar]");
    expect(rail).toContain("height: 100%");
    expect(rail).toContain("--unsys-canvas-sidebar-wash");
    expect(rail).toContain("[data-tap-end-session] button");
    expect(rail).toContain("--unsys-canvas-sidebar-accent");
    expect(read("package.json")).toContain('"unsys-canvas": "^0.1.1"');
  });
});
