import { describe, expect, it } from "vitest";
import { createRegionBodySchema, simulateRegionBodySchema } from "@/lib/schemas/regions";
import { publicKnowledgeRegionCandidatePayload } from "@/lib/regions/knowledge-region-candidate";
import {
  PROFESSOR_DEFINED_SIMULATION_REJECTED_MESSAGE,
  assertNoProfessorDefinedSimulationStrategies,
  professorDefinedSimulationFields,
} from "@/lib/regions/rejected-simulation-input";
import { FLOW_EMBEDDING_DIM, FLOW_EMBEDDING_MODEL_ID } from "@/lib/flow-embedding";
import type { KnowledgeRegionCandidateRender } from "@/lib/regions/knowledge-region-candidate";

describe("professor-defined simulation input", () => {
  it("rejects strategy_ids and custom_strategies aliases", () => {
    expect(professorDefinedSimulationFields({ name: "Limits" })).toEqual([]);
    expect(professorDefinedSimulationFields({ strategy_ids: [] })).toEqual(["strategy_ids"]);
    expect(professorDefinedSimulationFields({ customStrategies: [{ prompt: "x" }] })).toEqual([
      "customStrategies",
    ]);
    expect(() => assertNoProfessorDefinedSimulationStrategies({ strategyIds: ["balanced"] })).toThrow(
      PROFESSOR_DEFINED_SIMULATION_REJECTED_MESSAGE,
    );
  });

  it("fails create and simulate schemas when those fields are present", () => {
    const create = createRegionBodySchema.safeParse({
      name: "Limits",
      protocol_ids: ["p1"],
      strategy_ids: ["balanced"],
    });
    expect(create.success).toBe(false);
    if (!create.success) {
      expect(create.error.issues[0]?.message).toBe(PROFESSOR_DEFINED_SIMULATION_REJECTED_MESSAGE);
    }
    const simulate = simulateRegionBodySchema.safeParse({
      custom_strategies: [{ prompt: "Stay on substitution." }],
    });
    expect(simulate.success).toBe(false);
    const ok = createRegionBodySchema.safeParse({
      name: "Limits",
      protocol_ids: ["p1"],
    });
    expect(ok.success).toBe(true);
  });

  it("strips catalog geometry from public candidate payloads", () => {
    const payload = {
      knowledge_region_id: "r1",
      candidate_id: "learner-1",
      embedding_model_id: FLOW_EMBEDDING_MODEL_ID,
      space: "path",
      dim: FLOW_EMBEDDING_DIM,
      clusters: [{ id: "c1", strategy_id: "balanced", strategy_name: "Balanced" }],
      observations: [
        {
          id: "emb-1",
          created_at: "2026-12-16T00:00:00.000Z",
          flow_id: "p1",
          run_id: "run-1",
          nearest_cluster_id: "c1",
          unsys: { distance: 0.2, excess: 0.1, steps: 2 },
          cluster_distances: [{ cluster_id: "c1", l2: 0.1, nearest: true, in_cluster: true }],
        },
      ],
      unsys: { average: 0.2, observation_count: 1, scored_count: 1, flows: [] },
      path: { segments: [], span: null },
      pairwise: { observation_ids: ["emb-1"], matrix: [[0]] },
      model_versions: [
        {
          model_id: FLOW_EMBEDDING_MODEL_ID,
          is_default: true,
          observations: [
            {
              id: "emb-1",
              nearest_cluster_id: "c1",
              cluster_distances: [{ cluster_id: "c1", l2: 0.1, nearest: true, in_cluster: true }],
            },
          ],
        },
      ],
    } as KnowledgeRegionCandidateRender;
    const publicPayload = publicKnowledgeRegionCandidatePayload(payload);
    expect(publicPayload).not.toHaveProperty("clusters");
    expect(publicPayload.observations[0]).not.toHaveProperty("nearest_cluster_id");
    expect(publicPayload.observations[0]).not.toHaveProperty("cluster_distances");
    expect(publicPayload.observations[0]?.unsys.distance).toBe(0.2);
    expect(publicPayload.model_versions?.[0]?.observations).toEqual([{ id: "emb-1" }]);
  });
});
