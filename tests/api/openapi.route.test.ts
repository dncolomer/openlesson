import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/v3/openapi.json/route";
import { AGENT_TOOL_SURFACE } from "@/lib/pow-api/agent-tool-surface";

describe("GET /api/v3/openapi.json", () => {
  it("returns OpenAPI 3.1 spec covering all AGENT_TOOL_SURFACE operations with canonical scopes", async () => {
    const req = new NextRequest("https://uncertain.systems/api/v3/openapi.json");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const spec = await res.json();
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.components.securitySchemes.bearerAuth.scheme).toBe("bearer");
    expect(spec.components.securitySchemes).not.toHaveProperty("oauth2");
    expect(JSON.stringify(spec)).not.toContain("authorizationCode");
    expect(JSON.stringify(spec)).not.toContain("workspaces:read");

    for (const entry of AGENT_TOOL_SURFACE) {
      const op = spec.paths[entry.rest.path]?.[entry.rest.method.toLowerCase()];
      expect(op, `${entry.rest.method} ${entry.rest.path}`).toBeDefined();
      expect(op.operationId).toBe(entry.name);
    }
  });
});
