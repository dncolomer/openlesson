import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET, PATCH } from "@/app/api/editor/[draft]/route";
import {
  createActivityEditorDraft,
  resetActivityEditorDraftStore,
} from "@/lib/activity-editor/draft-store";
import { convertToExcalidrawElements } from "@/lib/work-canvas/work-canvas";

const params = (draft: string) => Promise.resolve({ draft });

describe("activity editor draft API", () => {
  beforeEach(() => {
    resetActivityEditorDraftStore("memory");
  });

  it("returns 404 for an unknown draft", async () => {
    const res = await GET(new NextRequest("http://localhost/api/editor/missing"), {
      params: params("missing"),
    });
    expect(res.status).toBe(404);
  });

  it("saves and reloads a starting board on the same draft token", async () => {
    const minted = await createActivityEditorDraft({ organizationId: "org-1" });
    const [element] = convertToExcalidrawElements(
      [{ type: "text", id: "open-1", x: 10, y: 10, width: 120, height: 40, text: "Start here" }],
      { regenerateIds: false },
    );
    const patch = await PATCH(
      new NextRequest(`http://localhost/api/editor/${minted.token}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          board: {
            status: "saved",
            scene: { elements: [element], appState: {}, files: {} },
          },
        }),
      }),
      { params: params(minted.token) },
    );
    expect(patch.status).toBe(200);
    const saved = (await patch.json()) as {
      draft: { board: { status: string; itemCount: number } };
    };
    expect(saved.draft.board.status).toBe("saved");
    expect(saved.draft.board.itemCount).toBeGreaterThan(0);

    const get = await GET(new NextRequest(`http://localhost/api/editor/${minted.token}`), {
      params: params(minted.token),
    });
    expect(get.status).toBe(200);
    const loaded = (await get.json()) as {
      draft: { board: { status: string; itemCount: number } };
    };
    expect(loaded.draft.board.status).toBe("saved");
    expect(loaded.draft.board.itemCount).toBe(saved.draft.board.itemCount);
  });
});
