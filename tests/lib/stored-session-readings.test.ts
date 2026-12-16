import { afterEach, describe, expect, it, vi } from "vitest";
import { persistCompletedFlowEmbedding, resetFlowEmbeddingStore } from "@/lib/flow-embedding-store";
import { productDistanceReading } from "@/lib/readings/service-distance";
import { storedReadingsBySessionEmbeddingId } from "@/lib/readings/stored-session-readings";
import { resetSessionV3EmbeddingJobs } from "@/lib/session-v3-embedding-jobs";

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

describe("stored session readings", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetFlowEmbeddingStore("memory");
    resetSessionV3EmbeddingJobs("memory");
  });

  it("reads host distance JSON including uncertainty_tree and ignores projectedPolicy", async () => {
    const originalFetch = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/v1/problems/") && url.endsWith("/distance")) {
        return Response.json({
          problem_id: "prob-v3",
          model: JSON.parse(String(init?.body || "{}")).model,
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
          uncertainty_tree: { distance: 0.1, excess: 0.2, steps: 1, sequence: ["root"] },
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
      ownerUserId: "owner-readings",
      flowKind: "verify",
      flowId: "flow-readings",
      embeddingsProblemId: "prob-v3",
      raw: RAW,
    });
    const readings = await storedReadingsBySessionEmbeddingId([stored.id]);
    const reading = readings.get(stored.id);
    expect(reading?.distanceResult?.distances[0]?.distance).toBe(0.25);
    expect(reading?.distanceResult?.uncertainty_tree?.distance).toBe(0.1);
    const product = productDistanceReading(reading?.distanceResult);
    expect(product.value).toBe(0.25);
    expect(product.source).toBe("professor");
    expect(product.uncertaintyTree?.distance).toBe(0.1);
  });

  it("parses nested reference_embeddings on a stored copy and stays empty without one", async () => {
    const { parseStoredServiceDistanceResult } = await import("@/lib/readings/service-distance");
    const nested = parseStoredServiceDistanceResult({
      problem_id: "p1",
      reference_embeddings: {
        distances: [
          {
            reference_id: "r1",
            reference_source: "generated",
            distance: 0.4,
            cosine_similarity: 0.6,
            l2_distance: 0.9,
          },
        ],
        average: { distance: 0.4, cosine_similarity: 0.6, l2_distance: 0.9 },
      },
      uncertainty_tree: { distance: 0.05, steps: 1, sequence: ["root"] },
    });
    expect(nested?.distances[0]?.reference_source).toBe("generated");
    expect(nested?.average?.distance).toBe(0.4);
    expect(nested?.uncertainty_tree?.distance).toBe(0.05);
    expect(await storedReadingsBySessionEmbeddingId([])).toEqual(new Map());
  });
});
