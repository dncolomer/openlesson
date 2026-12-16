import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  distanceUncertaintyTreeSection,
  returnedReferenceEmbeddings,
} from "@/lib/flowcfg-embeddings-distance";

const ROOT = join(__dirname, "../..");

describe("embeddings host distance adapter", () => {
  it("reads uncertainty_tree and returned reference embeddings from host JSON only", () => {
    const result = {
      problem_id: "p1",
      distances: [{ reference_id: "r1", distance: 0.2 }],
      average: { distance: 0.2 },
      uncertainty_tree: { distance: 0.05 },
      reference_embeddings: [{ id: "r1", embedding: [0.1, 0.2] }],
    };
    expect(distanceUncertaintyTreeSection(result)).toEqual({ distance: 0.05 });
    expect(returnedReferenceEmbeddings(result)).toEqual([{ id: "r1", embedding: [0.1, 0.2] }]);
    expect(distanceUncertaintyTreeSection({})).toBeNull();
  });

  it("does not compute product distance or tree-mismatch in the app adapter", () => {
    const src = readFileSync(join(ROOT, "lib/flowcfg-embeddings-distance.ts"), "utf8");
    expect(src).toContain("POST /v1/problems/{id}/distance");
    expect(src).not.toContain("treeMismatch");
    expect(src).not.toContain("scorePolicySequence");
    expect(src.toLowerCase()).not.toContain("reference solutions");
  });
});
