import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { catalogHostProblemsForPicker } from "@/lib/lti/catalog";
import { normalizeFlowcfgTags } from "@/lib/flowcfg-embeddings-api";
import {
  mergeProblemPinJson,
  parseSessionProblemPin,
  pinFromFlow,
  resolvePinnedVersion,
} from "@/lib/problems/session-pin";

const ROOT = join(__dirname, "../..");

describe("problem catalog v2 wiring", () => {
  it("normalizes tags and keeps the picker free of labelled-set gates", () => {
    expect(normalizeFlowcfgTags([" Bayes ", "bayes", "Tree"])).toEqual(["bayes", "tree"]);
    const items = catalogHostProblemsForPicker([
      {
        id: "p1",
        title: "Drafty",
        statement: "Solve.",
        tags: ["bayes"],
        version: null,
        published_version: null,
        visibility: "org",
        starting_canvas: { elements: [] },
        references: [],
        host_response: {},
      },
    ]);
    expect(items[0]).toMatchObject({
      id: "p1",
      tags: ["bayes"],
      version: null,
      visibility: "org",
    });
  });

  it("pins sessions to problem id and version in columns and JSON", () => {
    const pin = pinFromFlow({ embeddingsProblemId: "rprob_1", embeddingsProblemVersion: 3 });
    expect(pin).toEqual({ embeddingsProblemId: "rprob_1", embeddingsProblemVersion: 3 });
    expect(mergeProblemPinJson({ kind: "verify" }, pin)).toMatchObject({
      embeddings_problem_id: "rprob_1",
      embeddings_problem_version: 3,
    });
    expect(parseSessionProblemPin({ embeddings_problem_id: "rprob_1", embeddings_problem_version: 2 })).toEqual({
      embeddingsProblemId: "rprob_1",
      embeddingsProblemVersion: 2,
    });
    expect(
      resolvePinnedVersion({
        session: { embeddings_problem_id: "rprob_1" },
        flowVersion: 4,
      }),
    ).toEqual({ embeddingsProblemId: "rprob_1", embeddingsProblemVersion: 4 });
  });

  it("keeps the authorize callback deprecated and seals org host keys", () => {
    const authorize = readFileSync(join(ROOT, "app/api/internal/embeddings/authorize/route.ts"), "utf8");
    expect(authorize).toContain("Deprecated");
    expect(authorize).toContain("deprecated: true");
    const admin = readFileSync(join(ROOT, "app/api/admin/embeddings-host-keys/route.ts"), "utf8");
    expect(admin).not.toMatch(/console\.(log|info|debug).*secret/i);
    expect(readFileSync(join(ROOT, "lib/embeddings/org-host-key.ts"), "utf8")).toContain("sealString");
    expect(readFileSync(join(ROOT, "lib/prepare-problem.ts"), "utf8")).toContain("publishFlowcfgProblem");
    expect(readFileSync(join(ROOT, "lib/embeddings/org-keys.ts"), "utf8")).toContain(
      "platformEmbeddingsApiKey",
    );
    expect(readFileSync(join(ROOT, "lib/pow-api/agent-flow-management.ts"), "utf8")).toContain("draft_only");
  });

  it("documents the backfill script without applying it", () => {
    const script = readFileSync(join(ROOT, "scripts/backfill-problem-catalog-v2.mjs"), "utf8");
    expect(script).toContain("--apply");
    expect(script).toContain("Do not run against production from an agent");
    expect(script).toContain("/v1/problems");
    expect(readFileSync(join(ROOT, "docs/PROBLEM_CATALOG_V2.md"), "utf8")).toContain(
      "backfill-problem-catalog-v2.mjs",
    );
  });
});
