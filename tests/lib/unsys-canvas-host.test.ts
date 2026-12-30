import { describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { UnsysCanvasEventCollector, unsysCanvasStyleForTheme } from "unsys-canvas/core";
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
import {
  sessionSidebarStyleToUnsysCanvasStyle,
  unsysCanvasInkChrome,
} from "@/lib/unsys-canvas/unsys-canvas-style";
import { unsysCanvasInitialScene } from "@/lib/unsys-canvas/unsys-canvas-opening-scene";
import {
  UnsysCanvasPowAdapter,
  UNSYS_CANVAS_POW_EVENT_GAPS,
  applyUnsysCanvasEventToScene,
  unsysCanvasHistoryFromKeyboardEvent,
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

describe("Unsys Canvas is the only board", () => {
  it("does not keep a query switch or the in-repo Excalidraw board", () => {
    expect(existsSync(join(ROOT, "lib/unsys-canvas/unsys-canvas-switch.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "lib/unsys-canvas/use-unsys-canvas-switch.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "components/ExcalidrawCanvas.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/session-view/session-work-surface.tsx"))).toBe(false);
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

  it("applies package palettes, theme, and grid off for hosted appearance", () => {
    const lightPalette = unsysCanvasStyleForTheme("light");
    const themed = sessionSidebarStyleToUnsysCanvasStyle(
      parseSessionSidebarStyle({
        canvas: {
          background: "#0a0c10",
          stroke: "#e8eaee",
          zenMode: false,
          gridMode: true,
        },
      }),
      "light",
    );
    expect(themed.theme).toBe("light");
    expect(themed.canvas.gridMode).toBe(false);
    expect(themed.canvas.background).toBe(lightPalette.canvas.background);
    expect(themed.tokens.background).toBe(lightPalette.tokens.background);
    expect(sessionSidebarStyleToUnsysCanvasStyle(null, "dark").theme).toBe("dark");
  });

  it("stores dark ink in light mode and inverted ink in dark mode", () => {
    const light = unsysCanvasInkChrome(unsysCanvasStyleForTheme("light").canvas, "light");
    const dark = unsysCanvasInkChrome(unsysCanvasStyleForTheme("dark").canvas, "dark");
    expect(light.currentItemStrokeColor).toMatch(/^#[0-4]/);
    expect(dark.currentItemStrokeColor).toMatch(/^#[0-4]/);
  });
});

describe("work canvas grid default", () => {
  it("opens empty boards with the grid off", () => {
    expect(emptyIleWorkCanvasScene().appState.gridModeEnabled).toBe(false);
    expect(parseSessionSidebarStyle({}).canvas.gridMode).toBe(false);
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
  it("matches in-repo action kinds for draw, move, delete, pan, zoom, commands, and dictate", () => {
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
          raw.command("concepts", { prompt: "Concepts", selectedElements: [rect] }),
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

  it("maps 0.5.0 stroke position events to move", () => {
    const rect = el("rectangle", "r1");
    const adapter = new UnsysCanvasPowAdapter();
    adapter.reset(scene([rect]));
    expect(
      kinds(
        adapter.ingest([
          {
            seq: 1,
            ts: 1,
            type: "stroke",
            payload: {
              id: "r1",
              type: "rectangle",
              pointCount: 2,
              from: { x: 40, y: 40 },
              to: { x: 120, y: 80 },
            },
          },
        ]),
      ),
    ).toEqual(["move"]);
  });

  it("drops questions, marker, and clear-marker until the PoW catalog has those actions", () => {
    const adapter = new UnsysCanvasPowAdapter();
    adapter.reset(emptyIleWorkCanvasScene());
    const raw = new UnsysCanvasEventCollector();
    expect(adapter.ingest(raw.command("questions", { prompt: "Questions" }))).toEqual([]);
    expect(adapter.ingest(raw.command("marker", { prompt: "Marker" }))).toEqual([]);
    expect(adapter.ingest(raw.command("clear-marker", { prompt: "Clear marker" }))).toEqual([]);
  });

  it("drops fragment:extract until the PoW catalog has a fragment action", () => {
    const adapter = new UnsysCanvasPowAdapter();
    adapter.reset(emptyIleWorkCanvasScene());
    const raw = new UnsysCanvasEventCollector();
    const events = raw.fragment({ sourceElementId: "a", newElementId: "b", kind: "text", length: 4, via: "drag" });
    expect(events[0]?.type).toBe("fragment:extract");
    expect(adapter.ingest(events)).toEqual([]);
  });

  it("classifies capture-phase shortcuts as undo/redo, not scene delete/draw", () => {
    expect(unsysCanvasHistoryFromKeyboardEvent({ key: "z", metaKey: true })).toBe("undo");
    expect(unsysCanvasHistoryFromKeyboardEvent({ key: "z", ctrlKey: true })).toBe("undo");
    expect(unsysCanvasHistoryFromKeyboardEvent({ key: "z", metaKey: true, shiftKey: true })).toBe(
      "redo",
    );
    expect(unsysCanvasHistoryFromKeyboardEvent({ key: "y", ctrlKey: true })).toBe("redo");
    expect(unsysCanvasHistoryFromKeyboardEvent({ key: "z" })).toBeNull();

    const rect = el("rectangle", "r1");
    const adapter = new UnsysCanvasPowAdapter();
    adapter.reset(scene([rect]));
    expect(kinds(adapter.noteHistory("undo"))).toEqual(["undo"]);

    const deleted = scene([{ ...rect, isDeleted: true }]);
    const raw = new UnsysCanvasEventCollector();
    expect(
      kinds(
        adapter.ingest(
          [
            ...raw.history("undo"),
            {
              seq: 2,
              ts: 2,
              type: "element:deleted",
              payload: { id: "r1", element: { ...rect, isDeleted: true } },
            },
          ],
          deleted,
        ),
      ),
    ).toEqual([]);

    const sceneOnly = new UnsysCanvasPowAdapter();
    sceneOnly.reset(scene([rect]));
    expect(
      kinds(
        sceneOnly.ingest(
          [
            {
              seq: 1,
              ts: 1,
              type: "element:deleted",
              payload: { id: "r1", element: { ...rect, isDeleted: true } },
            },
          ],
          deleted,
        ),
      ),
    ).toEqual(["delete"]);

    vi.useFakeTimers();
    const later = new UnsysCanvasPowAdapter();
    later.reset(scene([rect]));
    expect(kinds(later.noteHistory("redo"))).toEqual(["redo"]);
    later.ingest(
      [
        {
          seq: 1,
          ts: 1,
          type: "element:added",
          payload: { id: "r1", element: rect },
        },
      ],
      scene([rect]),
    );
    expect(kinds(later.ingest([], scene([rect])))).toEqual([]);
    vi.advanceTimersByTime(700);
    const redraw = el("ellipse", "e2");
    expect(kinds(later.ingest([{ seq: 3, ts: 3, type: "element:added", payload: { id: "e2", element: redraw } }], scene([rect, redraw])))).toEqual([
      "draw_ellipse",
    ]);
    vi.useRealTimers();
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
  it("mounts UnsysCanvasHost on verify and authoring preview", () => {
    const phases = read("components/verify-session/verify-session-phases.tsx");
    expect(phases).toContain("UnsysCanvasHost");
    expect(phases).toContain("onAsk={handleAskSelected}");
    expect(phases).toContain("onCanvasPowActions={handleCanvasPowActions}");
    expect(phases).not.toContain("<WorkCanvas");
    expect(phases).not.toContain("useUnsysCanvasSwitch");
    const frame = read("components/verification-interface-frame.tsx");
    expect(frame).toContain("UnsysCanvasHost");
    expect(frame).not.toContain("LiveExcalidrawCanvas");
    const host = read("components/unsys-canvas/unsys-canvas-host.tsx");
    expect(host).toContain('from "unsys-canvas"');
    expect(host).toContain("unsys-canvas/styles.css");
    expect(host).toContain("onEvent={handleEvents}");
    expect(host).toContain('window.addEventListener("keydown", onKeyDown, true)');
    expect(host).toContain("adapterRef.current.noteHistory");
    expect(host).toContain("unsysCanvasHistoryFromKeyboardEvent");
    expect(host).toContain("publishRef.current(events)");
    expect(host).toContain("sessionSidebarStyleToUnsysCanvasStyle");
    expect(host).toContain("unsysCanvasLearnOnlyHostCommands");
    expect(host).toContain("sessionSidebarStyleToUnsysCanvasStyle(sidebarStyle, appearance)");
    expect(host).toContain("unsysCanvasInkChrome");
    expect(host).not.toContain("hostedLightBoardSceneNeedsAdapt");
    expect(host).not.toContain("adaptHostedLightBoardScene");
    expect(host).not.toContain("installHostedLightBoardGridPatch");
    expect(host).not.toContain("gridSize: 40");
    expect(host).toContain("SessionPowLogOverlay");
    expect(host).toContain("UnsysCanvasDataSlot");
    expect(host).toContain("commandsConfig");
    expect(host).toContain("restrictBuiltinCatalog");
    expect(host).toContain("SelectedToolsCanvasFrame");
    expect(host).toContain("preferSubmit");
    expect(host).toContain("commandsConfigHasSubmitTab");
    expect(read("components/unsys-canvas/selected-tools-canvas-frame.tsx")).toContain(
      "data-unsys-canvas-prefer-submit",
    );
    expect(host).toContain("commandBridge");
    expect(host).toContain("createHostCommandBridge");
    expect(host).toContain("canvasRef");
    expect(host).toContain("hostCanvasPresence");
    expect(read("lib/unsys-canvas/extended-commands-from-canvas.ts")).toContain("travelTo");
    expect(host).toContain("presence.upsert");
    expect(phases).toContain("studentCanvasCommandActor");
    expect(phases).not.toContain("participantIdentity.badgeLabel");
    expect(phases).not.toContain("Unknown participant");
    expect(host).toContain("spawnRegion");
    expect(host).toContain("boardEditPolicy");
    expect(host).not.toContain("components/extended-commands");
    expect(host).not.toContain("CanvasExtendedCommandsPanel");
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
    expect(read("package.json")).toContain('"unsys-canvas": "^0.8.1"');
    // Live collaboration (Invite) stays off in the app until it is designed as a feature.
    expect(host).not.toMatch(/\bcollaboration=|\binvite\b|inviteHint/);
    // Do not intercept right-click; unsys-canvas injects Commands into Excalidraw's menu.
    expect(host).not.toMatch(/onContextMenu|addEventListener\("contextmenu"/);
  });
});
