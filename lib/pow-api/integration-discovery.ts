import { KNOWLEDGE_REGION_API_BASE, PROTOCOL_API_BASE } from "@/lib/api/agent-api-paths";

export const UNCERTAIN_SYSTEMS_SCOPE = {
  product: "Uncertain Systems",
  mission:
    "Verify learning using real product proof of work, not quizzes in isolation.",
  pillars: [
    "Protocol management: create, list, update, and delete knowledge verification protocols",
    "Knowledge Regions: create, list, update, delete, simulate, and retrieve candidate/run data",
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

Embeddings host (separate Bearer REST, not MCP): reference embeddings at POST/GET /v1/problems/{id}/reference-embeddings (alias /references); GET/POST /v1/problems/{id}/uncertainty-tree; distance sections reference_embeddings and uncertainty_tree. Still supported: /v1/signals/tree-mismatch, /v1/uncertainty-models. Call them reference embeddings, not reference solutions.
`;
  }

  if (uri === "uncertain-systems://proof-of-work-loop") {
    return `# Protocol management

ChatGPT, Claude, coding agents, or any MCP client authorizes with a Bearer key and manages knowledge verification protocols and knowledge regions. Proof of work is recorded in the product UI.

## Recommended loop
1. **list_protocols**: existing knowledge verification protocols
2. **create_protocol** / POST ${PROTOCOL_API_BASE}: send challenge (The Protocol Challenge). Do not send kind.
3. **get_protocol** / GET ${PROTOCOL_API_BASE}/{protocol_id}
4. **update_protocol** / PATCH ${PROTOCOL_API_BASE}/{protocol_id}
5. **get_knowledge_region_options** / GET ${KNOWLEDGE_REGION_API_BASE}/options
6. **create_knowledge_region** / POST ${KNOWLEDGE_REGION_API_BASE} (protocol_ids; Uncertain Systems prepares simulated data)
7. **get_knowledge_region** / GET ${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}
8. **get_knowledge_region_candidate**: distance to the professor's reference, how the work develops, how the learner used AI

## Quick orientation
Call **list_protocols** for knowledge verification protocols owned by this key. Call **list_knowledge_regions** for regions.

Headless start_session / upload_proof_of_work / end_session are not public agent tools. Snapshot and Stash are not public agent tools.
`;
  }

  return null;
}
