import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  AGENT_API_PUBLIC_ERRORS,
  AGENT_API_SCHEMAS,
  AGENT_API_STRATEGY_IDS,
  agentApiEmbeddingsHostMarkdown,
  agentApiPathModelVersionsMarkdown,
  protocolApiSkillMarkdown,
} from "@/lib/pow-api/agent-api-docs";
import { AGENT_TOOL_SURFACE } from "@/lib/pow-api/agent-tool-surface";
import { EXPLORATION_STRATEGY_IDS } from "@/lib/regions/region-simulation";
import { MCP_COMPAT_EVIDENCE_TOOLS, MCP_EVIDENCE_TOOLS } from "@/lib/pow-api/mcp-tools/evidence-tools";

const ROOT = join(__dirname, "../..");

describe("agent API docs catalog", () => {
  it("lists built-in catalog ids and rejects client strategy fields", () => {
    expect(AGENT_API_STRATEGY_IDS).toEqual([...EXPLORATION_STRATEGY_IDS]);
    const create = MCP_EVIDENCE_TOOLS.find((tool) => tool.name === "create_knowledge_region");
    expect(create?.inputSchema.properties).not.toHaveProperty("custom_strategies");
    expect(create?.inputSchema.properties).not.toHaveProperty("strategy_ids");
    expect(create?.description).toContain("400");
    expect(
      MCP_COMPAT_EVIDENCE_TOOLS.find((tool) => tool.name === "get_knowledge_region_candidate")
        ?.description,
    ).toContain("Reference Proximity, Mental Model Maturity, AI use, Skills Model");
  });

  it("covers public errors and complex schemas used by the docs UI", () => {
    expect(AGENT_API_PUBLIC_ERRORS.map((error) => error.code)).toEqual(
      expect.arrayContaining([
        "unauthorized",
        "organization_id_required",
        "rate_limit_exceeded",
        "not_found",
        "validation_error",
      ]),
    );
    expect(AGENT_API_SCHEMAS.map((schema) => schema.id)).toEqual(
      expect.arrayContaining([
        "enforced_channels",
        "unsys_model_seed",
        "custom_strategies",
        "simulation_job",
        "knowledge_region",
        "candidate",
        "uncertainty_model",
      ]),
    );
  });

  it("keeps public/skill.md equal to the generated catalog", () => {
    const skill = protocolApiSkillMarkdown();
    expect(readFileSync(join(ROOT, "public/skill.md"), "utf8")).toBe(skill);
    expect(skill).toContain("generate_problem_on_open");
    expect(skill).toContain("get_protocol_url");
    expect(skill).toContain("full-access");
    expect(skill).toContain("**Skill file:** `/skill.md`");
    expect(skill).not.toContain("Headless session upload is not a public agent API");
    expect(skill).not.toContain("is **not** a public agent API");
    for (const tool of AGENT_TOOL_SURFACE) {
      expect(skill).toContain(`### ${tool.name}`);
      expect(skill).toContain(`\`${tool.rest.method} ${tool.rest.path}\``);
      expect(skill).toContain(`**MCP:** \`${tool.name}\``);
    }
    for (const id of EXPLORATION_STRATEGY_IDS) {
      expect(skill).toContain(id);
    }
    expect(skill).toContain("Do not send `strategy_ids` or `custom_strategies`");
    expect(skill).toContain("error.code");
    expect(skill).not.toContain("api_plan_required");
    expect(skill).not.toContain("Dashboard Integrations");
    expect(skill).toContain("unsys_model_seed");
    expect(skill).not.toContain("xai_file_id");
    expect(skill).not.toContain("upload_protocol_file");
    expect(skill).not.toContain("/api/v3/protocols/files");
    expect(skill).toContain("## Interpreting result fields");
    expect(skill).toContain("/visualization-ideas.md");
    expect(skill).toContain("observations[].unsys.distance");
    expect(skill).toContain("Skills");
    expect(skill).toContain("Uncertainty reduction");
    expect(skill).toContain("v3 proof-of-work embeddings");
    expect(skill).not.toContain("cluster_distances");
    expect(skill).not.toContain("nearest_cluster_id");
    expect(skill).not.toContain("—");
    expect(skill).toContain("flowcfg-v2.1-learned-d96");
    expect(skill).toContain("only comparable within one");
    expect(skill).toContain("independent of Path model");
    expect(skill).toContain("Path model versions");
    expect(skill).not.toMatch(/openlesson/i);
    expect(skill).not.toMatch(/\b(profiling|landed|anonymous)\b/i);
    expect(skill).not.toMatch(/\b(cheat|cheating|proctor)/i);
    for (const tool of AGENT_TOOL_SURFACE) {
      expect(skill).toContain(tool.name);
    }
    const pathModels = agentApiPathModelVersionsMarkdown();
    expect(pathModels).toContain("## Path model versions");
    expect(skill).toContain(pathModels);
    expect(readFileSync(join(ROOT, "docs/KNOWLEDGE_REGION_API.md"), "utf8")).toContain(
      pathModels,
    );
    const embeddingsHost = agentApiEmbeddingsHostMarkdown();
    expect(embeddingsHost).toContain("## Embeddings host");
    expect(embeddingsHost).toContain("/v1/problems/{id}/reference-embeddings");
    expect(embeddingsHost).toContain("/v1/problems/{id}/references");
    expect(embeddingsHost).toContain("/v1/problems/{id}/uncertainty-tree");
    expect(embeddingsHost).toContain("reference_embeddings");
    expect(embeddingsHost).toContain("uncertainty_tree");
    expect(embeddingsHost).toContain("/v1/signals/tree-mismatch");
    expect(embeddingsHost).toContain("/v1/uncertainty-models");
    expect(embeddingsHost).toContain("not reference solutions");
    expect(embeddingsHost).not.toContain("—");
    expect(skill).toContain(embeddingsHost);
    expect(readFileSync(join(ROOT, "docs/EMBEDDINGS_API.md"), "utf8")).toContain(
      embeddingsHost,
    );
    expect(readFileSync(join(ROOT, "lib/pow-api/mcp-tools/helpers.ts"), "utf8")).toContain(
      "reference-embeddings",
    );
    expect(readFileSync(join(ROOT, "README.md"), "utf8")).toContain(
      "/v1/problems/{id}/reference-embeddings",
    );
  });

  it("ships visualization-ideas.md and coding-agents index points at it", () => {
    const viz = readFileSync(join(ROOT, "public/visualization-ideas.md"), "utf8");
    expect(viz).toContain("name: visualization-ideas");
    expect(viz).toContain("four readings");
    expect(viz).toContain("## 2. Mental Model Maturity (required)");
    expect(viz).toContain("## 3. Skills (required)");
    expect(viz).toContain("## 4. AI use (required)");
    expect(viz).toContain("value_band");
    expect(viz).toContain("[0, 1]");
    expect(viz).toContain("Uncertain (0 to 0.25)");
    expect(viz).toContain("Partial (0.25 to 0.5)");
    expect(viz).toContain("Connected (0.5 to 0.75)");
    expect(viz).toContain("Coherent (0.75 to 1)");
    expect(viz).not.toContain("## 2. Skills (required)");
    expect(viz).not.toContain("Cluster wheel");
    expect(viz).toContain("nearest_cluster_id");
    expect(viz).toContain("unsys.distance");
    expect(viz).not.toMatch(/openlesson/i);
    expect(viz).not.toMatch(/\b(profiling|landed|anonymous|scoring)\b/i);
    expect(viz).not.toMatch(/\b(cheat|cheating|proctor)/i);
    const coding = readFileSync(join(ROOT, "public/coding-agents.md"), "utf8");
    expect(coding).toContain("/visualization-ideas.md");
  });
});
