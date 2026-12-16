import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "../..");

describe("docs/STORAGE.md", () => {
  const text = readFileSync(join(ROOT, "docs/STORAGE.md"), "utf8");

  it("states the app vs embeddings-service split without banned copy", () => {
    expect(text).toContain("v3 proof-of-work embeddings");
    expect(text).toContain("flowcfg-v3-skill-d96");
    expect(text).toContain("flowcfg-v3-aiuse-d96");
    expect(text).toContain("POST /v1/problems/{id}/distance");
    expect(text).toContain("reference embeddings");
    expect(text).toContain("Uncertainty reduction");
    expect(text).toContain("session_embedding_jobs");
    expect(text).toContain("session_model_embeddings");
    expect(text).toContain("session_reference_distances");
    expect(text).toContain("must not compute reference distance or tree-mismatch");
    expect(text).toContain("additive");
    expect(text).not.toMatch(/openlesson/i);
    expect(text).not.toContain("—");
    expect(text).not.toMatch(/\b(profiling|landed|anonymous|scoring)\b/i);
    expect(text).not.toMatch(/\b(cheat|cheating|proctor)\b/i);
    expect(text).not.toMatch(/\bcluster/i);
  });
});
