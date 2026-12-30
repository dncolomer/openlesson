import { createElement } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { CanvasStatusCard } from "@/components/activity-editor/canvas-status-card";
import {
  activityEditorAuthorFieldsFrom,
  activityEditorHasChallenge,
  activityEditorPublishBody,
  applyRemoteActivityEditorDraft,
  canvasWorkIsReady,
  canvasWorkStatusLabel,
  emptyActivityEditorDraft,
  emptyCanvasWorkState,
  formatBoardSummary,
  formatReferenceSummary,
  incomingActivityEditorDraftIsStale,
  liveCanvasItemCount,
  mergeActivityEditorDraft,
} from "@/lib/activity-editor/draft";
import {
  createActivityEditorDraft,
  getActivityEditorDraftByRaw,
  resetActivityEditorDraftStore,
  updateActivityEditorDraft,
} from "@/lib/activity-editor/draft-store";
import {
  activityEditorBoardPath,
  activityEditorPath,
  activityEditorReadyPath,
  activityEditorReferencePath,
} from "@/lib/activity-editor/paths";
import { activityPublishedFromDraft } from "@/lib/activity-editor/published";
import {
  activityEditorChannelName,
  activityEditorSyncMessage,
  parseActivityEditorSyncMessage,
} from "@/lib/activity-editor/sync";
import { seedPreparedOpeningCanvas } from "@/lib/work-canvas/flow-opening-canvas";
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

describe("activity editor draft sync", () => {
  it("names a channel and accepts matching BroadcastChannel payloads", () => {
    expect(activityEditorChannelName("abc")).toBe("us-activity-editor:abc");
    const message = activityEditorSyncMessage({
      draftToken: "abc",
      revision: 3,
      event: "saved-board",
    });
    expect(parseActivityEditorSyncMessage(message, "abc")).toEqual(message);
    expect(parseActivityEditorSyncMessage(message, "other")).toBeNull();
    expect(parseActivityEditorSyncMessage({ type: "nope" }, "abc")).toBeNull();
  });

  it("merges nested board patches without dropping the saved scene", () => {
    const boardScene = scene([el("text", "t1", { text: "Start here" })]);
    const current = emptyActivityEditorDraft({
      board: {
        status: "saved",
        scene: boardScene,
        itemCount: 1,
        elapsedSeconds: 0,
        durationMinutes: null,
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    });
    const opened = mergeActivityEditorDraft(current, { board: { status: "open" } });
    expect(opened.revision).toBe(1);
    expect(opened.board.status).toBe("open");
    expect(opened.board.scene?.elements.some((item) => item.id === "t1")).toBe(true);
  });

  it("keeps live title and challenge text when a stale poll or canvas tab returns", () => {
    const local = emptyActivityEditorDraft({
      revision: 2,
      name: "MultiplicaTest",
      problem: "Prove that the user knows how to multiply numbers. more",
      note: "work on the canvas and show your steps. extra",
      durationMinutes: "20",
    });
    const remote = emptyActivityEditorDraft({
      revision: 1,
      name: "Multiplication",
      problem: "",
      note: "",
      durationMinutes: "15",
      board: {
        status: "open",
        scene: null,
        itemCount: 0,
        elapsedSeconds: 0,
        durationMinutes: null,
        updatedAt: null,
      },
    });
    expect(incomingActivityEditorDraftIsStale(remote.revision, local.revision)).toBe(true);
    const merged = applyRemoteActivityEditorDraft(
      local,
      { ...remote, revision: 3 },
      activityEditorAuthorFieldsFrom(local),
    );
    expect(merged.revision).toBe(3);
    expect(merged.name).toBe("MultiplicaTest");
    expect(merged.problem).toContain("more");
    expect(merged.note).toContain("extra");
    expect(merged.durationMinutes).toBe("20");
    expect(merged.board.status).toBe("open");
  });
});

describe("activity editor board save/load", () => {
  beforeEach(() => {
    resetActivityEditorDraftStore("memory");
  });

  it("persists a starting board on the draft and seeds the learner canvas from it", async () => {
    const minted = await createActivityEditorDraft({ organizationId: "org-1" });
    const boardScene = scene([
      el("rectangle", "r1"),
      el("text", "t1", { text: "Bayes on the board" }),
    ]);
    const saved = await updateActivityEditorDraft({
      token: minted.token,
      patch: {
        name: "Bayes",
        board: {
          status: "saved",
          scene: boardScene,
          itemCount: liveCanvasItemCount(boardScene),
        },
      },
    });
    expect(saved?.payload.board.status).toBe("saved");
    expect(saved?.payload.board.itemCount).toBe(2);
    expect(formatBoardSummary(saved!.payload.board)).toBe("Starting board ready · 2 items");
    expect(canvasWorkIsReady(saved!.payload.board)).toBe(true);
    expect(activityEditorHasChallenge(saved!.payload)).toBe(true);

    const loaded = await getActivityEditorDraftByRaw(minted.token);
    expect(loaded?.payload.board.scene?.elements.map((item) => item.id)).toEqual(["r1", "t1"]);
    const seeded = seedPreparedOpeningCanvas(null, loaded?.payload.board.scene);
    expect(seeded.seeded).toBe(true);
    expect(seeded.scene.elements.some((item) => item.id === "t1")).toBe(true);

    const publish = activityEditorPublishBody(loaded!.payload, { type: "create_protocol" });
    expect(JSON.parse(publish.openingCanvasScene || "{}").elements).toHaveLength(2);
  });

  it("records a reference drawing with elapsed time", async () => {
    const minted = await createActivityEditorDraft({});
    const referenceScene = scene([el("arrow", "a1")]);
    const saved = await updateActivityEditorDraft({
      token: minted.token,
      patch: {
        reference: {
          status: "saved",
          scene: referenceScene,
          actions: [
            {
              toolName: "canvas",
              toolAction: "draw_arrow",
              metadata: { via: "excalidraw", element_ids: ["a1"] },
            },
          ],
          itemCount: 1,
          elapsedSeconds: 240,
          durationMinutes: 10,
        },
      },
    });
    expect(formatReferenceSummary(saved!.payload.reference)).toBe("Reference recorded · 4 min");
    expect(canvasWorkStatusLabel(saved!.payload.reference, "reference")).toContain("4 min");
    const publish = activityEditorPublishBody(saved!.payload, {});
    expect(publish.createReference).toBe("1");
    expect(publish.durationMinutes).toBe("15");
    expect(publish.referenceRaw).toBeTruthy();
    const raw = JSON.parse(publish.referenceRaw);
    expect(raw.genModel.rootId).toBe("root");
    expect(raw.pow.some((row: { tool_action?: string }) => row.tool_action === "draw_arrow")).toBe(
      true,
    );
    expect(raw.pow.some((row: { tool_action?: string }) => row.tool_action === "canvas_document")).toBe(
      true,
    );
  });

  it("keeps a published summary across later autosaves and concurrent writes", async () => {
    const minted = await createActivityEditorDraft({
      payload: { name: "Bayes", problem: "P(D|+)?" },
    });
    const published = activityPublishedFromDraft({
      activityId: "flow-1",
      publicToken: "pub-1",
      name: "Bayes",
      problem: "P(D|+)?",
      durationMinutes: "20",
      conversationLanguage: "en",
    });
    const saved = await updateActivityEditorDraft({
      token: minted.token,
      patch: { published },
    });
    expect(saved?.payload.published?.publicToken).toBe("pub-1");

    const autosave = await updateActivityEditorDraft({
      token: minted.token,
      patch: { name: "Medical test Bayes", durationMinutes: "25" },
    });
    expect(autosave?.payload.name).toBe("Medical test Bayes");
    expect(autosave?.payload.published?.publicToken).toBe("pub-1");
    expect(autosave?.payload.published?.durationMinutes).toBe("20");

    await Promise.all([
      updateActivityEditorDraft({
        token: minted.token,
        patch: { note: "keep the thank-you payload" },
      }),
      updateActivityEditorDraft({
        token: minted.token,
        patch: { published },
      }),
    ]);
    const loaded = await getActivityEditorDraftByRaw(minted.token);
    expect(loaded?.payload.published?.activityId).toBe("flow-1");
    expect(loaded?.payload.published?.publicToken).toBe("pub-1");
  });

  it("exposes dedicated board and reference routes for a draft token", () => {
    expect(activityEditorPath("tok")).toBe("/author/tok");
    expect(activityEditorBoardPath("tok")).toBe("/author/tok/board");
    expect(activityEditorReferencePath("tok")).toBe("/author/tok/reference");
    expect(activityEditorReadyPath("tok")).toBe("/author/tok/ready");
  });

  it("records live TAP actions on the reference canvas and themes ink", () => {
    const page = readFileSync(join(__dirname, "../../components/activity-editor/canvas-work-page.tsx"), "utf8");
    expect(page).toContain("onCanvasPowActions");
    expect(page).toContain("actionsRef");
    expect(page).toContain("unsysCanvasInkChrome");
    expect(page).toContain("UnsysCanvasHost");
    expect(page).toContain("AssignmentPanel");
    expect(page).toContain("activitySolveOpeningScene");
    expect(page).toContain("commandsConfig");
    expect(page).toContain("actions: kind === \"reference\" ? actionsRef.current : []");
    expect(page).toContain("Recording canvas work. Microphone stays off until you press Dictate.");
    expect(page).not.toContain("Recording…");
  });
});

describe("activity editor copy", () => {
  it("offers prepare-the-canvas and compact status cards instead of an embedded board", () => {
    const html = renderToStaticMarkup(createElement(ActivityEditor));
    expect(html).toContain("Starting board (optional)");
    expect(html).toContain("data-activity-prepare-canvas");
    expect(html).toContain("Record your reference solve");
    expect(html).toContain("data-activity-exercise-time");
    expect(html).toContain("data-activity-reference-time");
    expect(html).not.toContain("Live preview");
    expect(html).not.toContain("data-lti-commands-preview");
    expect(html).not.toContain("data-lti-reference-canvas");
    expect(html).not.toContain("Start on the canvas");
    expect(html).not.toMatch(/openlesson/i);

    const idle = renderToStaticMarkup(
      createElement(CanvasStatusCard, {
        kind: "board",
        work: emptyCanvasWorkState(),
        href: "/editor/x/board",
        onOpen: () => undefined,
        onRedo: () => undefined,
        onRemove: () => undefined,
      }),
    );
    expect(idle).toContain("not started");
    expect(idle).toContain("Open");

    const done = renderToStaticMarkup(
      createElement(CanvasStatusCard, {
        kind: "board",
        work: {
          status: "saved",
          scene: scene([el("text", "t1", { text: "Hi" })]),
          itemCount: 6,
          elapsedSeconds: 0,
          durationMinutes: null,
          updatedAt: null,
        },
        href: "/editor/x/board",
        onOpen: () => undefined,
        onRedo: () => undefined,
        onRemove: () => undefined,
      }),
    );
    expect(done).toContain("Starting board ready · 6 items");
    expect(done).toContain("Redo");
    expect(done).toContain("Remove");
  });
});
