import { beforeEach, describe, expect, it, vi } from "vitest";

type Call = { table: string; op: string; payload?: unknown };
const calls: Call[] = [];
let currentModel = "flowcfg-v1-d96";

function builder(table: string) {
  let op = "select";
  let payload: unknown;
  const chain: Record<string, unknown> = {};
  const done = () => {
    calls.push({ table, op, payload });
    if (table === "knowledge_regions" && op === "select") {
      return { data: { embedding_model_id: currentModel }, error: null };
    }
    return { data: { id: "region-1" }, error: null };
  };
  Object.assign(chain, {
    select: () => chain,
    eq: () => chain,
    update: (value: unknown) => {
      op = "update";
      payload = value;
      return chain;
    },
    upsert: (value: unknown) => {
      op = "upsert";
      payload = value;
      return Promise.resolve(done());
    },
    maybeSingle: () => Promise.resolve(done()),
  });
  return chain;
}

vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: () => true,
  createAdminClient: () => ({ from: (table: string) => builder(table) }),
}));

const spec = {
  name: "Limits",
  embedding_model_id: "flowcfg-v2.1-learned-d96",
  dim: 96,
  centroid: Array.from({ length: 96 }, (_, i) => (i === 1 ? 1 : 0)),
  cohort_cohesion: 0.9,
  mean_radius: 0.2,
  cosine_threshold: 0.5,
  subject_count: 3,
  subjects: [],
};

describe("knowledge region persistence keeps the stored centroid's model", () => {
  beforeEach(() => {
    calls.length = 0;
  });

  it("stores a v2.1 centroid beside an existing v1 region without overwriting it", async () => {
    currentModel = "flowcfg-v1-d96";
    const { persistKnowledgeRegion } = await import("@/lib/regions/region-simulation-persistence");
    await persistKnowledgeRegion({
      id: "region-1",
      ownerUserId: "me",
      name: "Limits",
      description: "d",
      spec: spec as never,
      flowId: "flow-a",
      createdBy: "me",
      kind: "verification",
    });
    const update = calls.find((call) => call.table === "knowledge_regions" && call.op === "update");
    expect(update?.payload).not.toHaveProperty("centroid");
    expect(update?.payload).not.toHaveProperty("embedding_model_id");
    const side = calls.find((call) => call.table === "knowledge_region_centroids");
    expect(side?.payload).toMatchObject({
      knowledge_region_id: "region-1",
      embedding_model_id: "flowcfg-v2.1-learned-d96",
    });
  });

  it("updates the row in place when it is already in the default model", async () => {
    currentModel = "flowcfg-v2.1-learned-d96";
    const { persistKnowledgeRegion } = await import("@/lib/regions/region-simulation-persistence");
    await persistKnowledgeRegion({
      id: "region-1",
      ownerUserId: "me",
      name: "Limits",
      description: "d",
      spec: spec as never,
      flowId: "flow-a",
      createdBy: "me",
      kind: "verification",
    });
    const update = calls.find((call) => call.table === "knowledge_regions" && call.op === "update");
    expect(update?.payload).toMatchObject({ embedding_model_id: "flowcfg-v2.1-learned-d96" });
    expect(calls.some((call) => call.table === "knowledge_region_centroids")).toBe(false);
  });
});
