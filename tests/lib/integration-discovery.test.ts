import { describe, expect, it } from "vitest";
import {
  buildIntegrationSurfaces,
  buildMcpResourceContent,
} from "@/lib/pow-api/integration-discovery";

describe("integration-discovery", () => {
  it("builds dual REST and MCP surfaces", () => {
    const surfaces = buildIntegrationSurfaces("https://uncertain.systems");
    expect(surfaces).toHaveLength(2);
    expect(surfaces.map((s) => s.transport)).toEqual(["rest", "mcp"]);
    expect(surfaces[0]?.entrypoint).toContain("/api/v3/protocols");
    expect(surfaces[0]?.entrypoint).not.toContain("/api/v3/flows");
    expect(surfaces[1]?.entrypoint).toContain("/api/mcp");
    expect(surfaces[1]?.auth).toContain("Bearer");
  });

  it("serves MCP resource markdown for scope and proof-of-work loop", () => {
    const scope = buildMcpResourceContent("uncertain-systems://integration-scope", "https://uncertain.systems");
    expect(scope).toContain("Uncertain Systems");
    expect(scope).toContain("REST");
    expect(scope).toContain("/v1/problems/{id}/reference-embeddings");
    expect(scope).toContain("not reference solutions");

    const loop = buildMcpResourceContent("uncertain-systems://proof-of-work-loop", "https://uncertain.systems");
    expect(loop).toContain("create_protocol");
    expect(loop).toContain("list_protocols");
    expect(loop).toContain("get_protocol");
    expect(loop).toContain("update_protocol");
    expect(loop).toContain("create_knowledge_region");
    expect(loop).toContain("get_knowledge_region_options");
    expect(loop).not.toContain("create_flow");
    expect(loop).not.toContain("link_flow");
    expect(loop).not.toContain("apply_map_tool");
    expect(loop).not.toContain("get_learning_progress");
    expect(loop).not.toContain("lwm_snapshot");
  });
});
