import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_MODEL_ID,
  FLOW_EMBEDDING_V1_MODEL_ID,
  FLOW_EMBEDDING_V21_MODEL_ID,
  FLOW_EMBEDDING_V22_MODEL_ID,
  FLOW_EMBEDDING_V3_AIUSE_MODEL_ID,
  FLOW_EMBEDDING_V3_SKILL_MODEL_ID,
} from "@/lib/flow-embedding";
import { encodeFlowRaw } from "@/lib/flow-embedding-encode";
import { persistCompletedFlowEmbedding, resetFlowEmbeddingStore } from "@/lib/flow-embedding-store";
import {
  createFlowcfgCatalogProblem,
  getFlowcfgCatalogDataset,
  getFlowcfgProblemUncertaintyTree,
  getFlowcfgUncertaintyModel,
  listFlowcfgProblems,
  listReadyFlowcfgCatalogProblems,
  publishFlowcfgProblem,
  putFlowcfgProblemDraft,
  requestFlowcfgEmbeddings,
  requestFlowcfgUncertaintyModel,
} from "@/lib/flowcfg-embeddings-api";
import {
  isPowCatalogRejectedError,
  POW_CATALOG_REVISION,
  POW_CATALOG_VERSION,
  PowCatalogRejectedError,
} from "@/lib/pow-catalog";

const FIXTURE_RAW = {
  flowKind: "verify" as const,
  genModel: {
    chapterTitle: "Quadratic",
    rootId: "root",
    branches: [
      {
        id: "root",
        parentId: null,
        title: "Quadratic",
        question: "What is Quadratic?",
        territory: "quadratic",
        observation: "Quadratic is open.",
        depth: 0,
        status: "open",
        edges: [
          { toId: "cheap", price: 8 },
          { toId: "costly", price: 90 },
        ],
      },
      {
        id: "cheap",
        parentId: "root",
        title: "Complete the square",
        question: "What is Complete the square?",
        territory: "complete the square",
        observation: "Complete the square is open.",
        depth: 1,
        status: "open",
        edges: [{ toId: "cheap-leaf", price: 12 }],
      },
      {
        id: "cheap-leaf",
        parentId: "cheap",
        title: "Vertex form",
        question: "What is Vertex form?",
        territory: "vertex form",
        observation: "Vertex form is open.",
        depth: 2,
        status: "open",
        edges: [],
      },
      {
        id: "costly",
        parentId: "root",
        title: "Expand every term",
        question: "What is Expand every term?",
        territory: "expand every term",
        observation: "Expand every term is open.",
        depth: 1,
        status: "open",
        edges: [{ toId: "costly-leaf", price: 85 }],
      },
      {
        id: "costly-leaf",
        parentId: "costly",
        title: "Guess the roots",
        question: "What is Guess the roots?",
        territory: "guess the roots",
        observation: "Guess the roots is open.",
        depth: 2,
        status: "open",
        edges: [],
      },
    ],
  },
  projectedPolicy: {
    sequence: ["root", "cheap", "cheap-leaf"],
    steps: 3,
    excess: 0,
    distance: 20,
  },
  pow: [
    {
      type: "tool",
      tool_name: "speech-segment",
      tool_action: "speech_stop",
      timestamp_ms: 1,
      payload: "I complete the square.",
      metadata: { transcript_snapshot: "I complete the square." },
    },
  ],
};

describe("flowcfg embeddings persist client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetFlowEmbeddingStore("memory");
  });

  it("persistCompletedFlowEmbedding POSTs /v1/embed with structured raw and stores returned Path", async () => {
    const local = await encodeFlowRaw(FIXTURE_RAW);
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    resetFlowEmbeddingStore("memory");
    const stored = await persistCompletedFlowEmbedding({
      ownerUserId: "owner-embed",
      flowKind: "verify",
      flowId: "vf-embed",
      raw: FIXTURE_RAW,
    });
    expect(fetchSpy).toHaveBeenCalled();
    const call = fetchSpy.mock.calls.find(([input]) => String(input).includes("/v1/embed"));
    expect(call).toBeTruthy();
    expect(String(call![0])).toBe("http://flowcfg-embeddings.test/v1/embed");
    expect(String(call![0])).not.toContain("/v1/embeddings");
    const init = call![1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(String(init.headers && (init.headers as Record<string, string>).Authorization)).toContain(
      "Bearer ",
    );
    const body = JSON.parse(String(init.body)) as {
      model: string;
      pow_catalog_version?: string;
      pow_catalog_revision?: number;
      raw: { flowKind?: unknown; genModel?: { rootId?: string } };
      input?: unknown;
      space?: unknown;
      channel?: unknown;
    };
    expect(body.pow_catalog_version).toBe(POW_CATALOG_VERSION);
    expect(body.pow_catalog_revision).toBe(POW_CATALOG_REVISION);
    expect(body.pow_catalog_revision).toBe(2);
    const models = fetchSpy.mock.calls
      .filter(([input]) => String(input).includes("/v1/embed"))
      .map(([, req]) => (JSON.parse(String((req as RequestInit).body)) as { model?: string }).model);
    // Parent row keeps the hand-coded vector; the learned encode omits model so the host reports it.
    expect(models).toEqual(
      expect.arrayContaining([
        FLOW_EMBEDDING_V1_MODEL_ID,
        undefined,
        FLOW_EMBEDDING_V3_SKILL_MODEL_ID,
        FLOW_EMBEDDING_V3_AIUSE_MODEL_ID,
      ]),
    );
    expect(body.input).toBeUndefined();
    expect(body.space).toBeUndefined();
    expect(body.channel).toBeUndefined();
    expect(body.raw.flowKind).toBeUndefined();
    expect(body.raw.genModel).toMatchObject({ rootId: "root" });
    expect(stored.vector).toHaveLength(FLOW_EMBEDDING_DIM);
    expect(stored.vector).toEqual(local.vector);
    expect(stored.vector_path_text).toEqual(stored.vector);
    expect(stored.channel_vectors.path).toEqual(local.channel_vectors.path);
    expect(stored.raw.projectedPolicy?.sequence).toEqual(["root", "cheap", "cheap-leaf"]);
    expect(stored.embedding_model_id).toBe(FLOW_EMBEDDING_MODEL_ID);
    expect(Object.keys(stored.model_vectors ?? {}).sort()).toEqual(
      [FLOW_EMBEDDING_V1_MODEL_ID, FLOW_EMBEDDING_MODEL_ID].sort(),
    );
  });

  it("requestFlowcfgEmbeddings returns the service Path numbers", async () => {
    const local = await encodeFlowRaw(FIXTURE_RAW);
    const result = await requestFlowcfgEmbeddings(FIXTURE_RAW);
    expect(result.model).toBe(FLOW_EMBEDDING_MODEL_ID);
    expect(result.embedding).toEqual(local.vector);
  });

  it("requestFlowcfgEmbeddings omits model and accepts a host-reported v2.2 id", async () => {
    const local = await encodeFlowRaw(FIXTURE_RAW);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
      const parsed = JSON.parse(String(init?.body)) as { model?: string };
      expect(parsed.model).toBeUndefined();
      return Response.json({
        model: FLOW_EMBEDDING_V22_MODEL_ID,
        embedding: local.vector,
        channel_vectors: { path: local.vector },
      });
    });
    const result = await requestFlowcfgEmbeddings(FIXTURE_RAW);
    expect(result.model).toBe(FLOW_EMBEDDING_V22_MODEL_ID);
    expect(result.embedding).toEqual(local.vector);
    fetchSpy.mockRestore();
  });

  it("requestFlowcfgEmbeddings still accepts v2.1 when the host echoes a pinned request", async () => {
    const local = await encodeFlowRaw(FIXTURE_RAW, { model: FLOW_EMBEDDING_V21_MODEL_ID });
    const result = await requestFlowcfgEmbeddings(FIXTURE_RAW, { model: FLOW_EMBEDDING_V21_MODEL_ID });
    expect(result.model).toBe(FLOW_EMBEDDING_V21_MODEL_ID);
    expect(result.embedding).toEqual(local.vector);
  });

  it("requestFlowcfgEmbeddings rejects an unknown host model id", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        model: "flowcfg-not-a-path-model",
        embedding: Array.from({ length: FLOW_EMBEDDING_DIM }, () => 0),
        channel_vectors: { path: Array.from({ length: FLOW_EMBEDDING_DIM }, () => 0) },
      }),
    );
    await expect(requestFlowcfgEmbeddings(FIXTURE_RAW)).rejects.toThrow(
      /host answered with model 'flowcfg-not-a-path-model'/,
    );
  });

  it("requestFlowcfgEmbeddings tags every encode with pow-v1", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await requestFlowcfgEmbeddings(FIXTURE_RAW);
    const call = fetchSpy.mock.calls.find(([input]) => String(input).includes("/v1/embed"));
    const body = JSON.parse(String((call![1] as RequestInit).body)) as {
      pow_catalog_version: string;
      pow_catalog_revision: number;
    };
    expect(body.pow_catalog_version).toBe("pow-v1");
    expect(body.pow_catalog_revision).toBe(2);
    expect(POW_CATALOG_VERSION).toBe("pow-v1");
  });

  it("requestFlowcfgEmbeddings aborts when timeoutMs elapses", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      (_input, init) =>
        new Promise((resolve, reject) => {
          const signal = init?.signal;
          if (signal) {
            const onAbort = () => reject(Object.assign(new Error("The operation was aborted due to timeout"), { name: "TimeoutError" }));
            if (signal.aborted) onAbort();
            else signal.addEventListener("abort", onAbort, { once: true });
          }
          setTimeout(() => resolve(Response.json({})), 1000);
        }),
    );
    await expect(requestFlowcfgEmbeddings(FIXTURE_RAW, { timeoutMs: 20 })).rejects.toThrow(
      /timed out after 20ms/,
    );
  });

  it("requestFlowcfgEmbeddings turns HTTP 422 into PowCatalogRejectedError", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        { error: { message: "Unknown PoW catalog version", code: "pow_catalog_rejected" } },
        { status: 422 },
      ),
    );
    await expect(requestFlowcfgEmbeddings(FIXTURE_RAW)).rejects.toSatisfy((error: unknown) => {
      expect(isPowCatalogRejectedError(error)).toBe(true);
      expect(error).toBeInstanceOf(PowCatalogRejectedError);
      expect((error as Error).message).toMatch(/catalog/i);
      return true;
    });
    expect(errorSpy).toHaveBeenCalled();
    const logged = String(errorSpy.mock.calls[0]?.[0] ?? "");
    expect(logged).toMatch(/422/);
    expect(logged).toMatch(/pow-v1/);
  });

  it("requestFlowcfgEmbeddings rejects an OpenAI envelope response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        object: "list",
        model: FLOW_EMBEDDING_MODEL_ID,
        data: [{ object: "embedding", embedding: localZero(), index: 0 }],
        usage: { prompt_tokens: 1, total_tokens: 1 },
      }),
    );
    await expect(requestFlowcfgEmbeddings(FIXTURE_RAW)).rejects.toThrow(
      /OpenAI envelope is not supported/,
    );
  });
});

describe("flowcfg uncertainty-model client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("POSTs /v1/uncertainty-models with Bearer auth and hydrates the tree", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const result = await requestFlowcfgUncertaintyModel({
      problem: "Add 1/2 + 1/3. Give the sum as a simplified fraction.",
      subject: "fractions",
      depth: 4,
    });
    const call = fetchSpy.mock.calls.find(([input]) => String(input).includes("/v1/uncertainty-models"));
    expect(call).toBeTruthy();
    expect(String(call![0])).toBe("http://flowcfg-embeddings.test/v1/uncertainty-models");
    const init = call![1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(String((init.headers as Record<string, string>).Authorization)).toContain("Bearer sk-test-flowcfg");
    const body = JSON.parse(String(init.body)) as {
      problem: string;
      subject: string;
      depth: number;
      pow_catalog_version?: string;
    };
    expect(body.problem).toContain("1/2 + 1/3");
    expect(body.subject).toBe("fractions");
    expect(body.depth).toBe(4);
    expect(body.pow_catalog_version).toBe(POW_CATALOG_VERSION);
    expect(result.id).toMatch(/^um_/);
    expect(result.model.rootId).toBe("root");
    expect(result.model.branches.length).toBeGreaterThan(1);

    const stored = await getFlowcfgUncertaintyModel(result.id);
    expect(stored.id).toBe(result.id);
    expect(stored.model.rootId).toBe("root");
  });

  it("rejects a host tree that cannot be hydrated", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ id: "um_x", model: { branches: [] } }),
    );
    await expect(
      requestFlowcfgUncertaintyModel({ problem: "Add 1/2 + 1/3" }),
    ).rejects.toThrow(/invalid tree/i);
  });
});

describe("flowcfg catalog problem client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a problem without raw so the host generates the reference", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const created = await createFlowcfgCatalogProblem({
      title: "Generated ref problem",
      statement: "What is 1 + 1?",
    });
    const call = fetchSpy.mock.calls.find(([input]) => String(input).endsWith("/v1/problems"));
    expect(call).toBeTruthy();
    expect((call![1] as RequestInit).method).toBe("POST");
    const body = JSON.parse(String((call![1] as RequestInit).body)) as {
      title: string;
      statement: string;
      raw?: unknown;
    };
    expect(body.title).toBe("Generated ref problem");
    expect(body.statement).toBe("What is 1 + 1?");
    expect(body.raw).toBeUndefined();
    expect(created.id).toMatch(/^rprob_/);
    expect(created.reference_source).toBe("generated");
  });

  it("sends Path raw on create when the professor solved on the canvas", async () => {
    const created = await createFlowcfgCatalogProblem({
      title: "Professor ref problem",
      statement: "Compute PPV.",
      raw: FIXTURE_RAW,
    });
    expect(created.reference_source).toBe("reference");
    const tree = await getFlowcfgProblemUncertaintyTree(created.id);
    expect(tree.ok).toBe(true);
    if (!tree.ok) return;
    expect(tree.tree.tree_source).toBe("generated");
    expect(tree.tree.problem_id).toBe(created.id);
  });

  it("retries embed without problem_id and version when the host still runs catalog v1", async () => {
    const local = await encodeFlowRaw(FIXTURE_RAW);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
      const parsed = JSON.parse(String(init?.body)) as { problem_id?: string; version?: number };
      if (parsed.problem_id || parsed.version != null) {
        return Response.json({ error: { message: "unknown field" } }, { status: 400 });
      }
      return Response.json({
        model: FLOW_EMBEDDING_MODEL_ID,
        embedding: local.vector,
        channel_vectors: { path: local.vector },
      });
    });
    const result = await requestFlowcfgEmbeddings(FIXTURE_RAW, {
      problem_id: "rprob_old_host",
      version: 2,
    });
    expect(result.embedding).toEqual(local.vector);
    expect(fetchSpy.mock.calls.length).toBeGreaterThanOrEqual(2);
    const last = JSON.parse(String((fetchSpy.mock.calls.at(-1)?.[1] as RequestInit).body)) as {
      problem_id?: string;
      version?: number;
    };
    expect(last.problem_id).toBeUndefined();
    expect(last.version).toBeUndefined();
  });

  it("creates without draft_only when the host rejects catalog v2 fields", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      const parsed = JSON.parse(String(init?.body || "{}")) as { draft_only?: boolean };
      if (url.endsWith("/v1/problems") && init?.method === "POST" && parsed.draft_only) {
        return Response.json({ error: { message: "unknown field draft_only" } }, { status: 400 });
      }
      if (url.endsWith("/v1/problems") && init?.method === "POST") {
        return Response.json({
          id: "rprob_legacy",
          title: "Legacy",
          statement: "What is 1 + 1?",
          reference_source: "generated",
        });
      }
      return Response.json({ error: { message: "unexpected" } }, { status: 500 });
    });
    const created = await createFlowcfgCatalogProblem({
      title: "Legacy",
      statement: "What is 1 + 1?",
      draft_only: true,
      tags: ["bayes"],
    });
    expect(created.id).toBe("rprob_legacy");
    expect(fetchSpy.mock.calls.length).toBe(2);
  });

  it("falls back PUT /draft 404 to PATCH and publish 404 to GET", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith("/draft") && init?.method === "PUT") {
        return new Response("not found", { status: 404 });
      }
      if (url.includes("/v1/problems/") && init?.method === "PATCH") {
        return Response.json({
          id: "rprob_legacy",
          title: "Patched",
          statement: "What is 1 + 1?",
        });
      }
      if (url.endsWith("/publish") && init?.method === "POST") {
        return new Response("not found", { status: 404 });
      }
      if (url.endsWith("/v1/problems/rprob_legacy") && (!init?.method || init.method === "GET")) {
        return Response.json({
          id: "rprob_legacy",
          title: "Published",
          statement: "What is 1 + 1?",
        });
      }
      return Response.json({ error: { message: "unexpected" } }, { status: 500 });
    });
    const drafted = await putFlowcfgProblemDraft({
      problemId: "rprob_legacy",
      title: "Patched",
      statement: "What is 1 + 1?",
    });
    expect(drafted.title).toBe("Patched");
    const published = await publishFlowcfgProblem({ problemId: "rprob_legacy" });
    expect(published.id).toBe("rprob_legacy");
    expect(published.published_version).toBe(1);
  });

  it("lists ready published catalog problems that have references and a labelled set", async () => {
    const listed = await listFlowcfgProblems();
    expect(listed.some((row) => row.id === "rprob_stub_ready")).toBe(true);
    const ready = await listReadyFlowcfgCatalogProblems();
    expect(ready.some((row) => row.id === "rprob_stub_ready")).toBe(true);
    const dataset = await getFlowcfgCatalogDataset("rprob_stub_ready");
    expect(dataset.ok).toBe(true);
    if (!dataset.ok) return;
    expect(dataset.dataset.total).toBeGreaterThan(0);
  });
});

function localZero(): number[] {
  return Array.from({ length: FLOW_EMBEDDING_DIM }, () => 0);
}
