import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_V3_AIUSE_MODEL_ID,
  FLOW_EMBEDDING_V3_SKILL_MODEL_ID,
} from "@/lib/flow-embedding";
import { persistCompletedFlowEmbedding, resetFlowEmbeddingStore } from "@/lib/flow-embedding-store";
import {
  listMemorySessionV3Distances,
  listMemorySessionV3EmbeddingJobs,
  listMemorySessionV3ModelEmbeddings,
  resetSessionV3EmbeddingJobs,
} from "@/lib/session-v3-embedding-jobs";

const ROOT = join(__dirname, "../..");

const RAW = {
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
        edges: [{ toId: "cheap", price: 8 }],
      },
    ],
  },
  projectedPolicy: {
    sequence: ["root", "cheap"],
    steps: 2,
    excess: 0,
    distance: 8,
  },
  pow: [{ type: "tool", tool_name: "canvas", tool_action: "draw_text", timestamp_ms: 1 }],
};

describe("v3 embedding jobs", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetFlowEmbeddingStore("memory");
    resetSessionV3EmbeddingJobs("memory");
  });

  it("runs two v3 jobs per session and stores embeddings plus uncertainty trees", async () => {
    const stored = await persistCompletedFlowEmbedding({
      ownerUserId: "owner-v3",
      flowKind: "verify",
      flowId: "flow-v3",
      runId: "run-v3",
      raw: RAW,
    });
    const jobs = listMemorySessionV3EmbeddingJobs().filter(
      (job) => job.session_embedding_id === stored.id,
    );
    expect(jobs.map((job) => job.embedding_model_id).sort()).toEqual([
      FLOW_EMBEDDING_V3_AIUSE_MODEL_ID,
      FLOW_EMBEDDING_V3_SKILL_MODEL_ID,
    ]);
    expect(jobs.every((job) => job.status === "done")).toBe(true);
    expect(jobs.every((job) => job.uncertainty_tree?.session)).toBeTruthy();
    expect(jobs.every((job) => job.embed_response && Array.isArray((job.embed_response as { embedding?: unknown }).embedding))).toBe(
      true,
    );
    const embeddings = listMemorySessionV3ModelEmbeddings().filter(
      (row) => row.session_embedding_id === stored.id,
    );
    expect(embeddings).toHaveLength(2);
    expect(embeddings.every((row) => row.vector.length === FLOW_EMBEDDING_DIM)).toBe(true);
    expect(jobs.every((job) => job.distance_status === "skipped")).toBe(true);
    expect(listMemorySessionV3Distances()).toHaveLength(0);
  });

  it("stores the host distance JSON including uncertainty_tree and does not invent a local distance", async () => {
    const originalFetch = globalThis.fetch;
    const distanceUrls: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/v1/problems/") && url.endsWith("/distance")) {
        distanceUrls.push(url);
        const body = JSON.parse(String(init?.body || "{}")) as {
          model?: string;
          uncertainty_tree?: unknown;
        };
        expect(body.uncertainty_tree).toBeUndefined();
        return Response.json({
          problem_id: "prob-v3",
          model: body.model,
          distances: [
            {
              reference_id: "ref-1",
              reference_source: "professor",
              distance: 0.25,
              cosine_similarity: 0.75,
              l2_distance: 0.5,
            },
          ],
          average: { distance: 0.25, cosine_similarity: 0.75, l2_distance: 0.5 },
          uncertainty_tree: { distance: 0.1, source: "host" },
        });
      }
      if (url.includes("/v1/problems/")) {
        return Response.json({
          id: "prob-v3",
          title: "Quadratic",
          statement: "Complete the square.",
          references: [{ id: "ref-1", reference_source: "professor", raw: RAW }],
        });
      }
      return originalFetch(input as RequestInfo, init);
    });

    const stored = await persistCompletedFlowEmbedding({
      ownerUserId: "owner-v3-dist",
      flowKind: "verify",
      flowId: "flow-v3-dist",
      embeddingsProblemId: "prob-v3",
      raw: RAW,
    });
    const jobs = listMemorySessionV3EmbeddingJobs().filter(
      (job) => job.session_embedding_id === stored.id,
    );
    expect(jobs).toHaveLength(2);
    expect(jobs.every((job) => job.distance_status === "stored")).toBe(true);
    expect(jobs[0]?.distance_response?.uncertainty_tree).toEqual({ distance: 0.1, source: "host" });
    expect(jobs[0]?.problem_snapshot?.id).toBe("prob-v3");
    expect(jobs[0]?.uncertainty_tree?.returned).toEqual({ distance: 0.1, source: "host" });
    const distances = listMemorySessionV3Distances().filter(
      (row) => row.session_embedding_id === stored.id,
    );
    expect(distances).toHaveLength(2);
    expect(distances.every((row) => row.result.uncertainty_tree)).toBeTruthy();
    expect(distanceUrls.every((url) => url.includes("/v1/problems/prob-v3/distance"))).toBe(true);
    expect(distanceUrls.some((url) => url.includes("flow-v3-dist"))).toBe(false);
    expect(readFileSync(join(ROOT, "lib/session-v3-embedding-jobs.ts"), "utf8")).not.toContain(
      "treeMismatch",
    );
    expect(readFileSync(join(ROOT, "lib/flowcfg-embeddings-distance.ts"), "utf8")).not.toContain(
      "treeMismatch",
    );
  });
});
