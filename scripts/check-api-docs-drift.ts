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

function walkRoutes(dir: string, acc: string[] = []): string[] {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walkRoutes(full, acc);
    else if (name === "route.ts") acc.push(full);
  }
  return acc;
}

function normalizePath(value: string): string {
  return value
    .replace(/\\/g, "/")
    .replace(/\/route\.ts$/, "")
    .replace(/\[[^\]]+\]/g, "{}")
    .replace(/\{[^}]+\}/g, "{}");
}

const v3Root = path.join(ROOT, "app/api/v3");
const openapiKeys = new Set(
  Object.entries(openapi.paths).flatMap(([route, methods]) =>
    Object.keys(methods).map((method) => `${method.toUpperCase()} ${normalizePath(route)}`),
  ),
);
for (const file of walkRoutes(v3Root)) {
  const rel = file.slice(v3Root.length);
  const routePath = normalizePath(`/api/v3${rel}`);
  const source = fs.readFileSync(file, "utf8");
  for (const method of ["GET", "POST", "PATCH", "DELETE", "PUT"]) {
    const exported =
      new RegExp(`export async function ${method}\\b`).test(source) ||
      new RegExp(`export function ${method}\\b`).test(source) ||
      new RegExp(`export const ${method}\\b`).test(source) ||
      new RegExp(`export \\{[^}]*\\b${method}\\b`).test(source);
    if (!exported) continue;
    const key = `${method} ${routePath}`;
    if (!openapiKeys.has(key)) errors.push(`OpenAPI missing /api/v3 route: ${key}`);
  }
}

const guides = [
  "docs/integrations/non-lti/SKILL.md",
  "docs/integrations/lti/SKILL.md",
  "docs/PROOF_OF_WORK_API.md",
  "docs/KNOWLEDGE_REGION_API.md",
  "docs/CONCEPTS.md",
  "docs/CHANGELOG-integrators.md",
  "docs/EMBEDDINGS_API.md",
  "docs/STORAGE.md",
  "public/coding-agents.md",
  "app/docs/proof-of-work-api/page.tsx",
  "app/docs/proof-of-work-api/layout.tsx",
];
for (const guide of guides) {
  const full = path.join(ROOT, guide);
  if (!fs.existsSync(full)) {
    errors.push(`missing integration guide: ${guide}`);
    continue;
  }
  const text = fs.readFileSync(full, "utf8");
  if (/openlesson/i.test(text)) errors.push(`${guide} says openlesson`);
  if (text.includes("—")) errors.push(`${guide} contains an em dash`);
}
const nonLti = fs.readFileSync(path.join(ROOT, "docs/integrations/non-lti/SKILL.md"), "utf8");
for (const phrase of [
  "POST /api/v3/launches",
  "DELETE /api/v3/people",
  "/api/v3/activities",
  "Minimum `60`",
  "spaces or commas",
  "alias of `user`",
  "11111111-1111-4111-8111-111111111111",
]) {
  if (!nonLti.includes(phrase)) errors.push(`non-LTI guide missing: ${phrase}`);
}
if (/stored as candidate|alias of `candidate`|reports `candidate`/i.test(nonLti)) {
  errors.push("non-LTI guide still treats candidate as the canonical role");
}
const ltiGuide = fs.readFileSync(path.join(ROOT, "docs/integrations/lti/SKILL.md"), "utf8");
for (const phrase of ["/lti/launch", "path_alignment", "/author/", "/results/"]) {
  if (!ltiGuide.includes(phrase)) errors.push(`LTI guide missing: ${phrase}`);
}

if (/openlesson/i.test(skillMd)) errors.push("public/skill.md says openlesson");
if (skillMd.includes("—")) errors.push("public/skill.md contains an em dash");
if (!skillMd.includes("Skills")) {
  errors.push("public/skill.md missing: Skills");
}
if (!skillMd.includes("Uncertainty reduction")) {
  errors.push("public/skill.md missing: Uncertainty reduction");
}
if (!skillMd.includes("v3 proof-of-work embeddings")) {
  errors.push("public/skill.md missing: v3 proof-of-work embeddings");
}
if (skillMd.includes("cluster_distances") || skillMd.includes("nearest_cluster_id")) {
  errors.push("public/skill.md still frames cluster fields as product");
}
for (const phrase of [
  "/v1/problems/{id}/reference-embeddings",
  "/v1/problems/{id}/references",
  "/v1/problems/{id}/uncertainty-tree",
  "reference_embeddings",
  "uncertainty_tree",
  "/v1/signals/tree-mismatch",
  "/v1/uncertainty-models",
  "not reference solutions",
]) {
  if (!skillMd.includes(phrase)) errors.push(`public/skill.md missing embeddings host: ${phrase}`);
}

if (errors.length > 0) {
  console.error("API docs drift check FAILED:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}

console.log(`OK: All ${AGENT_TOOL_SURFACE.length} operations aligned across AGENT_TOOL_SURFACE, MCP, OpenAPI 3.1, and public/skill.md.`);
