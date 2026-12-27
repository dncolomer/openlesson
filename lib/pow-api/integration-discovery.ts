import { KNOWLEDGE_REGION_API_BASE, PROTOCOL_API_BASE } from "@/lib/api/agent-api-paths";

export const UNCERTAIN_SYSTEMS_SCOPE = {
  product: "Uncertain Systems",
  mission:
    "Verify learning using real product proof of work, not quizzes in isolation.",
  pillars: [
    "Protocol management: create, list, update, and delete knowledge verification protocols",
    "Knowledge Regions: create, list, update, delete, and simulate labelled sets. Class-level readings: Reference Proximity, Mental Model Maturity, Skills, AI use",
    "Proof of work is recorded in the product UI, not a public agent session loop",
  ],
  workspace_model:
    "Knowledge verification protocols and knowledge regions are independent families. Agents create and update those objects; learners record proof of work in the product UI.",
  integrator_model:
    "Partner agents authorize with a Bearer key and manage knowledge verification protocols and knowledge regions. ChatGPT, Claude, coding agents, or any MCP client uses the same REST and MCP surface.",
  docs: {
    api_reference: "/skill.md",
    coding_agents: "/coding-agents.md",
    human_guide: "/docs/proof-of-work-api",
    embeddings_host: "/docs/EMBEDDINGS_API.md",
  },
} as const;

export type IntegrationSurfaceRef = {
  transport: "rest" | "mcp";
  label: string;
  auth: string;
  entrypoint: string;
  when_to_use: string;
};

export function buildMcpEndpointPattern(baseUrl: string): string {
  const base = baseUrl.replace(/\/$/, "");
  return `POST ${base}/api/mcp`;
}

export function buildIntegrationSurfaces(baseUrl: string): IntegrationSurfaceRef[] {
  const base = baseUrl.replace(/\/$/, "");
  return [
    {
      transport: "rest",
      label: "Protocol management API (REST)",
      auth: "Authorization: Bearer <api_key>",
      entrypoint: `${base}${PROTOCOL_API_BASE}`,
      when_to_use:
        "Production integrations, server-side agents, and clients with standard HTTP + Bearer auth.",
    },
    {
      transport: "mcp",
      label: "Protocol management MCP (JSON-RPC)",
      auth: "Authorization: Bearer <api_key>",
      entrypoint: buildMcpEndpointPattern(baseUrl),
      when_to_use:
        "Cursor, Claude Desktop, Grok, and other MCP clients. Full parity with REST for protocol management.",
    },
  ];
}

export const MCP_RESOURCE_CATALOG = [
  {
    uri: "uncertain-systems://integration-scope",
    name: "Uncertain Systems integration scope",
    description: "What Uncertain Systems is, protocol and knowledge-region surfaces.",
    mimeType: "text/markdown",
  },
  {
    uri: "uncertain-systems://proof-of-work-loop",
    name: "Protocol management",
    description: "Knowledge verification protocol loop, REST + MCP tool mapping.",
    mimeType: "text/markdown",
  },
] as const;

export function buildMcpResourceContent(uri: string, baseUrl: string): string | null {
  const base = baseUrl.replace(/\/$/, "");

  if (uri === "uncertain-systems://integration-scope") {
    return `# Uncertain Systems integration scope

${UNCERTAIN_SYSTEMS_SCOPE.mission}

## Pillars
${UNCERTAIN_SYSTEMS_SCOPE.pillars.map((p) => `- ${p}`).join("\n")}

## Model
${UNCERTAIN_SYSTEMS_SCOPE.workspace_model}

## Integrator model
${UNCERTAIN_SYSTEMS_SCOPE.integrator_model}

## Surfaces (use either)
- **REST:** \`${base}${PROTOCOL_API_BASE}\` and \`${base}${KNOWLEDGE_REGION_API_BASE}\` with Bearer API key
- **MCP:** \`${buildMcpEndpointPattern(baseUrl)}\` with Bearer API key and JSON-RPC tools/list

Docs: ${base}${UNCERTAIN_SYSTEMS_SCOPE.docs.api_reference} · ${base}${UNCERTAIN_SYSTEMS_SCOPE.docs.coding_agents} · ${base}${UNCERTAIN_SYSTEMS_SCOPE.docs.human_guide}

Embeddings host (separate Bearer REST, not MCP): reference embeddings at POST/GET /v1/problems/{id}/reference-embeddings (alias /references); GET /v1/problems/{id}/uncertainty-tree; distance sections reference_embeddings and uncertainty_tree. Still supported: /v1/signals/tree-mismatch, /v1/uncertainty-models. Call them reference embeddings, not reference solutions.
`;
  }

  if (uri === "uncertain-systems://proof-of-work-loop") {
    return `# Protocol management

ChatGPT, Claude, coding agents, or any MCP client authorizes with a Bearer key and manages knowledge verification protocols and knowledge regions. Proof of work is recorded in the product UI.

## Recommended loop
1. **list_catalog_problems**: ready catalog problems
2. **create_protocol** / POST ${PROTOCOL_API_BASE}: pick catalog_problem_id or send challenge (The Protocol Challenge). Optional reference_trace. Do not send kind. Do not send a tree.
3. **prepare_problem** / POST ${PROTOCOL_API_BASE}/{protocol_id}/prepare-problem
4. **get_protocol_uncertainty_tree** / GET ${PROTOCOL_API_BASE}/{protocol_id}/uncertainty-tree
5. **get_protocol** / GET ${PROTOCOL_API_BASE}/{protocol_id}
6. **update_protocol** / PATCH ${PROTOCOL_API_BASE}/{protocol_id}
7. **get_protocol_url** / GET ${PROTOCOL_API_BASE}/{protocol_id}/url
8. **get_protocol_class_readings** / GET ${PROTOCOL_API_BASE}/{protocol_id}/readings: Reference Proximity, Mental Model Maturity, AI use, Skills Model, plus per-person stored readings
9. **list_protocol_people** / GET ${PROTOCOL_API_BASE}/{protocol_id}/people: external_user_id values
10. **get_protocol_person** / GET ${PROTOCOL_API_BASE}/{protocol_id}/people/{external_user_id}: all runs with stored readings
11. **get_protocol_simulation** / GET ${PROTOCOL_API_BASE}/{protocol_id}/simulation: simulated samples on that activity
11. Optional labelled set create: **get_knowledge_region_options** → **create_knowledge_region** → **get_knowledge_region**

## Quick orientation
Call **list_protocols** for knowledge verification protocols owned by this key. Call **list_knowledge_regions** for regions.

Headless start_session / upload_proof_of_work / end_session are not public agent tools. Snapshot and Stash are not public agent tools.
`;
  }

  return null;
}
