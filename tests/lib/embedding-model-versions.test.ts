import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_MODEL_ID,
  FLOW_EMBEDDING_PATH_MODEL_IDS,
  FLOW_EMBEDDING_V1_MODEL_ID,
  FLOW_EMBEDDING_V21_MODEL_ID,
  FLOW_EMBEDDING_V22_MODEL_ID,
} from "@/lib/flow-embedding";
import { withFlowEmbeddingModelVectors, type StoredFlowEmbedding } from "@/lib/flow-embedding-store";
import {
  mergeRegionModelCentroids,
  presentRegionModelVersions,
  type RegionModelCentroid,
} from "@/lib/regions/region-model-centroids";
import { presentKnowledgeRegionCandidateAllModels } from "@/lib/regions/knowledge-region-candidate";

function unit(index: number): number[] {
  const out = new Array(FLOW_EMBEDDING_DIM).fill(0);
  out[index] = 1;
  return out;
}

function centroid(
  modelId: RegionModelCentroid["model_id"],
  index: number,
  subjectCount = 3,
): RegionModelCentroid {
  return {
    model_id: modelId,
    is_default: modelId === FLOW_EMBEDDING_MODEL_ID,
    dim: FLOW_EMBEDDING_DIM,
    centroid: unit(index),
    cosine_threshold: 0.5,
    mean_radius: 0.2,
    cohort_cohesion: 0.9,
    subject_count: subjectCount,
  };
}

function embedding(id: string, vectors: Partial<Record<string, number[]>>, identity = "ada"): StoredFlowEmbedding {
  const v1 = vectors[FLOW_EMBEDDING_V1_MODEL_ID]!;
  const base: StoredFlowEmbedding = {
    id,
    owner_user_id: "me",
    flow_kind: "verify",
    flow_id: "flow-a",
    run_id: id,
    identity,
    source: "runner",
    embedding_model_id: FLOW_EMBEDDING_V1_MODEL_ID,
    dim: FLOW_EMBEDDING_DIM,
    vector: v1,
    vector_path_text: v1,
    channel_vectors: { path: v1 },
    raw: { flowKind: "verify", genModel: { chapterTitle: "", rootId: "r", branches: [] }, projectedPolicy: null, pow: [] },
    created_at: `2026-12-0${id.length}T00:00:00.000Z`,
  };
  const extra = vectors[FLOW_EMBEDDING_V21_MODEL_ID];
  return withFlowEmbeddingModelVectors(base, extra ? { [FLOW_EMBEDDING_V21_MODEL_ID]: extra } : {});
}

describe("embedding model versions", () => {
  afterEach(() => vi.restoreAllMocks());

  it("defaults to the learned v2.1 Path model and allowlists v2.2 without promoting it", () => {
    expect(FLOW_EMBEDDING_MODEL_ID).toBe("flowcfg-v2.1-learned-d96");
    expect(FLOW_EMBEDDING_V1_MODEL_ID).toBe("flowcfg-v1-d96");
    expect(FLOW_EMBEDDING_V22_MODEL_ID).toBe("flowcfg-v2.2-learned-d96");
    expect(FLOW_EMBEDDING_PATH_MODEL_IDS).toEqual([
      FLOW_EMBEDDING_V21_MODEL_ID,
      FLOW_EMBEDDING_V22_MODEL_ID,
      FLOW_EMBEDDING_V1_MODEL_ID,
    ]);
    expect(FLOW_EMBEDDING_PATH_MODEL_IDS).not.toContain("flowcfg-v3-skill-d96");
    expect(FLOW_EMBEDDING_PATH_MODEL_IDS).not.toContain("flowcfg-v3-aiuse-d96");
  });

  it("serves the default model's vector and keeps the v1 vector beside it", () => {
    const row = embedding("e1", {
      [FLOW_EMBEDDING_V1_MODEL_ID]: unit(0),
      [FLOW_EMBEDDING_V21_MODEL_ID]: unit(1),
    });
    expect(row.embedding_model_id).toBe(FLOW_EMBEDDING_V21_MODEL_ID);
    expect(row.vector).toEqual(unit(1));
    expect(row.channel_vectors.path).toEqual(unit(1));
    expect(row.model_vectors?.[FLOW_EMBEDDING_V1_MODEL_ID]).toEqual(unit(0));
  });

  it("leaves a row without a default-model vector tagged v1 so it is not mixed in", () => {
    const row = embedding("e2", { [FLOW_EMBEDDING_V1_MODEL_ID]: unit(0) });
    expect(row.embedding_model_id).toBe(FLOW_EMBEDDING_V1_MODEL_ID);
    expect(row.vector).toEqual(unit(0));
  });

  it("serves the default centroid in the usual region fields and lists every model", () => {
    const row = {
      id: "r1",
      embedding_model_id: FLOW_EMBEDDING_V1_MODEL_ID,
      dim: FLOW_EMBEDDING_DIM,
      centroid: unit(0),
      cosine_threshold: 0.7,
      mean_radius: 0.3,
      cohort_cohesion: 0.4,
      subject_count: 3,
    };
    const merged = mergeRegionModelCentroids(row, [centroid(FLOW_EMBEDDING_V21_MODEL_ID, 1, 12)]);
    expect(merged.embedding_model_id).toBe(FLOW_EMBEDDING_V21_MODEL_ID);
    expect(merged.centroid).toEqual(unit(1));
    expect(merged.cosine_threshold).toBe(0.5);
    expect(merged.mean_radius).toBe(0.2);
    expect(merged.cohort_cohesion).toBe(0.9);
    expect(merged.subject_count).toBe(12);
    expect(merged.model_centroids.map((item) => [item.model_id, item.is_default])).toEqual([
      [FLOW_EMBEDDING_V21_MODEL_ID, true],
      [FLOW_EMBEDDING_V1_MODEL_ID, false],
    ]);
    // The row's own v1 centroid is reported as stored.
    expect(merged.model_centroids[1]?.centroid).toEqual(unit(0));
    expect(merged.model_centroids[1]?.cosine_threshold).toBe(0.7);
    expect(merged.model_centroids[1]?.subject_count).toBe(3);
    expect(merged.model_centroids[0]?.subject_count).toBe(12);

    const v1Only = mergeRegionModelCentroids(row, []);
    expect(v1Only.embedding_model_id).toBe(FLOW_EMBEDDING_V1_MODEL_ID);
    expect(v1Only.centroid).toEqual(unit(0));
    expect(v1Only.subject_count).toBe(3);
  });

  it("does not expose centroid vectors on the API shape", () => {
    const versions = presentRegionModelVersions([
      centroid(FLOW_EMBEDDING_V21_MODEL_ID, 1),
      centroid(FLOW_EMBEDDING_V1_MODEL_ID, 0),
    ]);
    expect(versions[0]).toEqual({
      model_id: FLOW_EMBEDDING_V21_MODEL_ID,
      is_default: true,
      dim: FLOW_EMBEDDING_DIM,
      cosine_threshold: 0.5,
      mean_radius: 0.2,
      subject_count: 3,
    });
    expect(versions[0]).not.toHaveProperty("centroid");
  });

  it("returns candidate cluster distances per model without mixing spaces", () => {
    const parentBase = {
      id: "parent",
      name: "Limits",
      description: "region-simulation: 1 flows · Exploit-heavy · 3/strategy · 0 real",
      verify_flow_id: "flow-a",
      embedding_model_id: FLOW_EMBEDDING_V1_MODEL_ID,
      centroid: unit(0),
      cosine_threshold: 0,
    };
    const clusterBase = {
      id: "c-exploit",
      name: "Limits · Exploit-heavy",
      description: "region-simulation-cluster:exploit-heavy",
      embedding_model_id: FLOW_EMBEDDING_V1_MODEL_ID,
      centroid: unit(0),
      cosine_threshold: 0,
    };
    const parent = mergeRegionModelCentroids(parentBase, [centroid(FLOW_EMBEDDING_V21_MODEL_ID, 1)]);
    const cluster = mergeRegionModelCentroids(clusterBase, [centroid(FLOW_EMBEDDING_V21_MODEL_ID, 1)]);
    const both = embedding("o1", {
      [FLOW_EMBEDDING_V1_MODEL_ID]: unit(0),
      [FLOW_EMBEDDING_V21_MODEL_ID]: unit(2),
    });
    const v1Only = embedding("o22", { [FLOW_EMBEDDING_V1_MODEL_ID]: unit(0) });
    const payload = presentKnowledgeRegionCandidateAllModels({
      knowledgeRegionId: "parent",
      candidateId: "ada",
      space: "path",
      parent,
      clusters: [cluster],
      embeddings: [both, v1Only],
    });
    expect(payload.embedding_model_id).toBe(FLOW_EMBEDDING_V21_MODEL_ID);
    // Default-model fields only include rows that have a v2.1 vector.
    expect(payload.observations.map((row) => row.id)).toEqual(["o1"]);
    expect(payload.observations[0]?.cluster_distances[0]?.l2).toBeCloseTo(Math.SQRT2, 6);
    const [v21, v22, v1] = payload.model_versions ?? [];
    expect(v21).toMatchObject({ model_id: FLOW_EMBEDDING_V21_MODEL_ID, is_default: true });
    expect(v22).toMatchObject({ model_id: FLOW_EMBEDDING_V22_MODEL_ID, is_default: false });
    expect(v1).toMatchObject({ model_id: FLOW_EMBEDDING_V1_MODEL_ID, is_default: false });
    expect(v1?.observations.map((row) => row.id)).toEqual(["o1", "o22"]);
    expect(v1?.observations[0]?.cluster_distances[0]?.l2).toBeCloseTo(0, 6);
  });
});
