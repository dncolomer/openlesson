/**
 * CI drift check verifying single-contract alignment across:
 *   1. AGENT_TOOL_SURFACE
 *   2. MCP_EVIDENCE_TOOLS
 *   3. Generated OpenAPI 3.1 spec (buildV3OpenApiSpec)
 *   4. public/skill.md
 */
import fs from "node:fs";
import path from "node:path";
import { AGENT_TOOL_SURFACE } from "@/lib/pow-api/agent-tool-surface";
import { MCP_EVIDENCE_TOOLS } from "@/lib/pow-api/mcp-tools/evidence-tools";
import { buildV3OpenApiSpec } from "@/lib/pow-api/openapi";

const ROOT = process.cwd();
const skillMd = fs.readFileSync(path.join(ROOT, "public/skill.md"), "utf8");
const mcpNames = new Set(MCP_EVIDENCE_TOOLS.map((t) => t.name));
const openapi = buildV3OpenApiSpec("https://uncertain.systems");

const errors: string[] = [];

for (const entry of AGENT_TOOL_SURFACE) {
  if (!mcpNames.has(entry.name)) {
    errors.push(`MCP_EVIDENCE_TOOLS missing tool: ${entry.name}`);
  }
  const op = openapi.paths[entry.rest.path]?.[entry.rest.method.toLowerCase()];
  if (!op || op.operationId !== entry.name) {
    errors.push(`OpenAPI missing operation: ${entry.rest.method} ${entry.rest.path} (${entry.name})`);
  }
  if (!skillMd.includes(`\`${entry.name}\``)) {
    errors.push(`public/skill.md missing MCP tool name: ${entry.name}`);
  }
  if (!skillMd.includes(`\`${entry.rest.method} ${entry.rest.path}\``)) {
    errors.push(`public/skill.md missing REST route: ${entry.rest.method} ${entry.rest.path}`);
  }
  if (!skillMd.includes(`\`${entry.scope}\``)) {
    errors.push(`public/skill.md missing scope: ${entry.scope}`);
  }
}

if (skillMd.includes("workspaces:read") || skillMd.includes("workspaces:write")) {
  errors.push("public/skill.md still references retired workspaces:* scopes");
}

if (errors.length > 0) {
  console.error("API docs drift check FAILED:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}

console.log(`OK: All ${AGENT_TOOL_SURFACE.length} operations aligned across AGENT_TOOL_SURFACE, MCP, OpenAPI 3.1, and public/skill.md.`);
