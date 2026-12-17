import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  continueSessionBranchModel,
  generateSessionBranchModel,
  generateSessionBranchOpening,
  isUncertaintyModelDepthError,
  SESSION_BRANCH_GENERATE_TIMEOUT_MS,
} from "@/lib/session-branch-model-generate";
import { hydrateSessionBranchModel } from "@/lib/session-branch-model";

const origin = String(process.env.FLOWCFG_EMBEDDINGS_BASE_URL || "http://flowcfg-embeddings.test").replace(
  /\/+$/,
  "",
);

function node(id: string, parentId: string | null, title: string, depth: number, edges: Array<{ toId: string; price: number }>) {
  return {
    id,
    parentId,
    title,
    question: `What still has to be true about ${title}?`,
    territory: `${title} stays distinct.`,
    observation: `${title} is open on the board.`,
    depth,
    status: depth <= 1 ? "open" : "latent",
    edges,
  };
}

function hostedTree(problem: string) {
  return {
    chapterTitle: problem,
    rootId: "root",
    focusId: "root",
    step: 0,
    boardNotes: [],
    branches: [
      node("root", null, problem, 0, [{ toId: "c1", price: 12 }]),
      node("c1", "root", "First region", 1, []),
    ],
  };
}

describe("generateSessionBranchModel", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("refuses an empty chapter without calling the host", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const result = await generateSessionBranchModel({ chapterTitle: " ", chapterBrief: null });
    expect(result).toEqual({ ok: false, error: "A chapter is required." });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("POSTs /v1/uncertainty-models and hydrates the returned tree", async () => {
    const result = await generateSessionBranchOpening({
      chapterTitle: "Just war",
      chapterBrief: "When is a war permitted?",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.done).toBe(true);
    expect(result.continuation).toBeNull();
    expect(result.embeddingsModelId).toMatch(/^um_/);
    expect(result.model.branches.length).toBeGreaterThan(1);
    expect(result.model.rootId).toBe("root");
    expect(hydrateSessionBranchModel(result.model)?.rootId).toBe("root");
  });

  it("sends problem and guidance to the host and ignores leftover files", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const result = await generateSessionBranchModel({
      chapterTitle: "Just war",
      problem: "When is a war permitted?",
      guidance: "Keep the first ring on necessity.",
      artifacts: [
        {
          name: "brief.pdf",
          mimeType: "application/pdf",
          fileId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
        },
      ],
    });
    expect(result.ok).toBe(true);
    const call = fetchSpy.mock.calls.find(([input]) => String(input).includes("/v1/uncertainty-models"));
    expect(call).toBeTruthy();
    expect(String(call![0])).toBe(`${origin}/v1/uncertainty-models`);
    const init = call![1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(String((init.headers as Record<string, string>).Authorization)).toContain("Bearer ");
    const body = JSON.parse(String(init.body)) as {
      problem: string;
      misconceptions?: string[];
      depth: number;
    };
    expect(body.depth).toBe(4);
    expect(body.problem).toContain("When is a war permitted?");
    expect(body.problem).not.toContain("brief.pdf");
    expect(body.misconceptions).toContain("Keep the first ring on necessity.");
  });

  it("retries a depth-validation failure with a repair prompt", async () => {
    expect(SESSION_BRANCH_GENERATE_TIMEOUT_MS).toBeLessThan(60_000);
    expect(isUncertaintyModelDepthError(new Error("The field is 3 levels deep; 4 are required."))).toBe(
      true,
    );
    let calls = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (!url.includes("/v1/uncertainty-models")) {
        return new Response("not found", { status: 404 });
      }
      calls += 1;
      if (calls === 1) {
        return Response.json(
          { error: { message: "The field is 3 levels deep; 4 are required." } },
          { status: 502 },
        );
      }
      const body = JSON.parse(String(init?.body || "{}")) as {
        misconceptions?: string[];
        depth: number;
      };
      expect(body.depth).toBe(4);
      expect(body.misconceptions?.join(" ")).toMatch(/4 levels/i);
      return Response.json({
        id: "um_repaired",
        input_hash: "rep",
        depth: 4,
        cached: false,
        spend_usd: 0,
        model: hostedTree("Just war"),
      });
    });
    const result = await generateSessionBranchModel({
      chapterTitle: "Just war",
      chapterBrief: "A cause",
    });
    expect(result.ok).toBe(true);
    expect(calls).toBe(2);
  });

  it("returns a clear error when the host is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("fetch failed"));
    const result = await generateSessionBranchModel({
      chapterTitle: "Just war",
      chapterBrief: "A cause",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/could not be reached/i);
  });

  it("refuses an invalid host tree", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        id: "um_bad",
        input_hash: "abc",
        depth: 4,
        cached: false,
        spend_usd: 0,
        model: { chapterTitle: "empty", rootId: "root", branches: [] },
      }),
    );
    const result = await generateSessionBranchModel({
      chapterTitle: "Just war",
      chapterBrief: "A cause",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/invalid tree/i);
  });
});

describe("continueSessionBranchModel", () => {
  it("does not grow a professor seed", async () => {
    const seed = hostedTree("Priced");
    const result = await continueSessionBranchModel({
      chapterTitle: "Priced",
      chapterBrief: "A priced field.",
      continuation: { seedModel: seed },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.done).toBe(true);
    expect(result.model.branches.map((branch) => branch.id)).toEqual(["root", "c1"]);
  });
});
