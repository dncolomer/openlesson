/**
 * Single inventory of public agent tools (MCP tools/list + REST twins).
 * Professor journey: catalog pick or create, prepare-problem, view-only
 * uncertainty tree, class-level readings. Knowledge Regions remain
 * for labelled simulated sets. Learning Maps, workspaces, Helios map tools,
 * headless proof-of-work, Snapshot, and Stash are not public.
 */

import {
  CATALOG_PROBLEMS_API_PATH,
  CATALOG_TAGS_API_PATH,
  FLOW_UNSYS_SEED_API_PATH,
  KNOWLEDGE_REGION_API_BASE,
  KNOWLEDGE_REGION_JOBS_API_PATH,
  KNOWLEDGE_REGION_OPTIONS_API_PATH,
  ACCOUNT_API_BASE,
  PEOPLE_API_BASE,
  PROTOCOL_API_BASE,
  PROTOCOL_CLASS_READINGS_API_PATH,
  PROTOCOL_PEOPLE_API_PATH,
  PROTOCOL_PERSON_API_PATH,
  PROTOCOL_PREPARE_PROBLEM_API_PATH,
  PROTOCOL_VERSIONS_API_PATH,
  PROTOCOL_SETTINGS_API_BASE,
  PROTOCOL_SIMULATION_API_PATH,
  PROTOCOL_UNCERTAINTY_TREE_API_PATH,
  type PublicAgentApiFamily,
} from "@/lib/api/agent-api-paths";
import type { ApiKeyScope } from "./types";

export type AgentToolSurfaceEntry = {
  name: string;
  family: PublicAgentApiFamily;
  scope: ApiKeyScope;
  summary: string;
  /** REST twin — method + path pattern with {protocol_id} placeholder */
  rest: { method: "GET" | "POST" | "PATCH" | "DELETE"; path: string };
};

/** Canonical agent protocol ops — every entry has REST + MCP parity. */
export const AGENT_TOOL_SURFACE = [
  {
    name: "list_catalog_problems",
    family: "protocol",
    scope: "protocols:read",
    summary:
      "List ready catalog problems (reference embeddings, uncertainty tree, small labelled set).",
    rest: {
      method: "GET",
      path: CATALOG_PROBLEMS_API_PATH,
    },
  },
  {
    name: "list_catalog_tags",
    family: "protocol",
    scope: "protocols:read",
    summary: "List tags this organization can see (own plus public).",
    rest: {
      method: "GET",
      path: CATALOG_TAGS_API_PATH,
    },
  },
  {
    name: "list_protocols",
    family: "protocol",
    scope: "protocols:read",
    summary: "List knowledge verification protocols in the requested organization.",
    rest: {
      method: "GET",
      path: PROTOCOL_API_BASE,
    },
  },
  {
    name: "create_protocol",
    family: "protocol",
    scope: "protocols:write",
    summary:
      "Pick a ready catalog problem or create a new one. Optional professor canvas trace. Then prepare-problem.",
    rest: {
      method: "POST",
      path: PROTOCOL_API_BASE,
    },
  },
  {
    name: "get_protocol",
    family: "protocol",
    scope: "protocols:read",
    summary: "Read one knowledge verification protocol.",
    rest: {
      method: "GET",
      path: `${PROTOCOL_API_BASE}/{protocol_id}`,
    },
  },
  {
    name: "list_protocol_versions",
    family: "protocol",
    scope: "protocols:read",
    summary: "List published versions for one activity (number, published_at, content hash).",
    rest: {
      method: "GET",
      path: PROTOCOL_VERSIONS_API_PATH,
    },
  },
  {
    name: "get_protocol_url",
    family: "protocol",
    scope: "protocols:read",
    summary:
      "Public URL for a protocol. Optional identity (or id) is prepopulated; the learner is not asked for an ID.",
    rest: {
      method: "GET",
      path: `${PROTOCOL_API_BASE}/{protocol_id}/url`,
    },
  },
  {
    name: "update_protocol",
    family: "protocol",
    scope: "protocols:write",
    summary: "Update a knowledge verification protocol.",
    rest: {
      method: "PATCH",
      path: `${PROTOCOL_API_BASE}/{protocol_id}`,
    },
  },
  {
    name: "delete_protocol",
    family: "protocol",
    scope: "protocols:write",
    summary: "Delete a knowledge verification protocol.",
    rest: {
      method: "DELETE",
      path: `${PROTOCOL_API_BASE}/{protocol_id}`,
    },
  },
  {
    name: "list_protocol_links",
    family: "protocol",
    scope: "protocols:read",
    summary: "List extra labeled public URLs for a protocol.",
    rest: {
      method: "GET",
      path: `${PROTOCOL_API_BASE}/{protocol_id}/links`,
    },
  },
  {
    name: "create_protocol_link",
    family: "protocol",
    scope: "protocols:write",
    summary: "Mint an extra labeled public URL for a protocol. The label is stored on the session.",
    rest: {
      method: "POST",
      path: `${PROTOCOL_API_BASE}/{protocol_id}/links`,
    },
  },
  {
    name: "delete_protocol_link",
    family: "protocol",
    scope: "protocols:write",
    summary: "Remove an extra labeled public URL from a protocol.",
    rest: {
      method: "DELETE",
      path: `${PROTOCOL_API_BASE}/{protocol_id}/links/{link_id}`,
    },
  },
  {
    name: "prepare_problem",
    family: "protocol",
    scope: "protocols:write",
    summary:
      "Ready a protocol: reference embeddings, service-generated uncertainty tree, and a small labelled set.",
    rest: {
      method: "POST",
      path: PROTOCOL_PREPARE_PROBLEM_API_PATH,
    },
  },
  {
    name: "get_protocol_uncertainty_tree",
    family: "protocol",
    scope: "protocols:read",
    summary:
      "View the service-generated uncertainty tree for a protocol. Professors do not build or edit it.",
    rest: {
      method: "GET",
      path: PROTOCOL_UNCERTAINTY_TREE_API_PATH,
    },
  },
  {
    name: "get_protocol_class_readings",
    family: "protocol",
    scope: "protocols:read",
    summary:
      "Class-level readings from stored service fields: Reference Proximity, Mental Model Maturity, AI use, and Skills Model, plus per-person stored readings. Engine: v3 proof-of-work embeddings.",
    rest: {
      method: "GET",
      path: PROTOCOL_CLASS_READINGS_API_PATH,
    },
  },
  {
    name: "list_protocol_people",
    family: "protocol",
    scope: "protocols:read",
    summary:
      "List external user ids with completions on one activity or protocol. All runs, not only the latest.",
    rest: {
      method: "GET",
      path: PROTOCOL_PEOPLE_API_PATH,
    },
  },
  {
    name: "get_protocol_person",
    family: "protocol",
    scope: "protocols:read",
    summary:
      "All runs for one external_user_id on an activity, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model readings.",
    rest: {
      method: "GET",
      path: PROTOCOL_PERSON_API_PATH,
    },
  },
  {
    name: "get_protocol_simulation",
    family: "protocol",
    scope: "protocols:read",
    summary:
      "Read simulated samples stored on one activity or protocol. Does not require a knowledge region.",
    rest: {
      method: "GET",
      path: PROTOCOL_SIMULATION_API_PATH,
    },
  },
  {
    name: "prepare_protocol_board",
    family: "protocol",
    scope: "protocols:write",
    summary:
      "Mint a /prepare/{token} URL so a human can draw an optional starting board. This is not prepare-problem.",
    rest: {
      method: "POST",
      path: `${PROTOCOL_API_BASE}/{protocol_id}/prepare-board`,
    },
  },
  {
    name: "list_protocol_settings",
    family: "protocol",
    scope: "org:read",
    summary: "List named protocol canvas settings in the requested organization.",
    rest: {
      method: "GET",
      path: PROTOCOL_SETTINGS_API_BASE,
    },
  },
  {
    name: "create_protocol_setting",
    family: "protocol",
    scope: "org:write",
    summary:
      "Create a named protocol canvas setting. Style, preset, and stills are accepted and stored, then ignored on hosted screens.",
    rest: {
      method: "POST",
      path: PROTOCOL_SETTINGS_API_BASE,
    },
  },
  {
    name: "get_protocol_setting",
    family: "protocol",
    scope: "org:read",
    summary: "Read one named protocol canvas setting.",
    rest: {
      method: "GET",
      path: `${PROTOCOL_SETTINGS_API_BASE}/{id}`,
    },
  },
  {
    name: "update_protocol_setting",
    family: "protocol",
    scope: "org:write",
    summary:
      "Update a named protocol canvas setting. Style fields are accepted and stored, then ignored on hosted screens.",
    rest: {
      method: "PATCH",
      path: `${PROTOCOL_SETTINGS_API_BASE}/{id}`,
    },
  },
  {
    name: "delete_protocol_setting",
    family: "protocol",
    scope: "org:write",
    summary: "Delete a named protocol canvas setting (not the last row, not the factory lock).",
    rest: {
      method: "DELETE",
      path: `${PROTOCOL_SETTINGS_API_BASE}/{id}`,
    },
  },
  {
    name: "upload_protocol_setting_asset",
    family: "protocol",
    scope: "org:write",
    summary:
      "Upload a PNG/JPEG/WebP/GIF. Accepted for compatibility. Hosted screens ignore stills; set the canvas logo on GET/PATCH /api/v3/account.",
    rest: {
      method: "POST",
      path: `${PROTOCOL_SETTINGS_API_BASE}/{id}/assets`,
    },
  },
  {
    name: "preview_protocol_setting",
    family: "protocol",
    scope: "org:write",
    summary:
      "Mint a /preview/{token} URL so a human can see this setting on the real verification interface.",
    rest: {
      method: "POST",
      path: `${PROTOCOL_SETTINGS_API_BASE}/{id}/preview`,
    },
  },
  {
    name: "get_account",
    family: "protocol",
    scope: "org:read",
    summary: "Read the organization canvas logo. The only organization branding that hosted screens use.",
    rest: {
      method: "GET",
      path: ACCOUNT_API_BASE,
    },
  },
  {
    name: "update_account",
    family: "protocol",
    scope: "org:write",
    summary:
      "Set or clear the organization canvas logo. Custom colors, palettes, themes, and loading stills are accepted and ignored.",
    rest: {
      method: "PATCH",
      path: ACCOUNT_API_BASE,
    },
  },
  {
    name: "list_knowledge_regions",
    family: "knowledge_region",
    scope: "knowledge-regions:read",
    summary: "List knowledge regions in the requested organization.",
    rest: {
      method: "GET",
      path: KNOWLEDGE_REGION_API_BASE,
    },
  },
  {
    name: "get_knowledge_region_options",
    family: "knowledge_region",
    scope: "knowledge-regions:read",
    summary:
      "Wizard options for creating a knowledge region: protocols, AI-use catalog, and sample bounds.",
    rest: {
      method: "GET",
      path: KNOWLEDGE_REGION_OPTIONS_API_PATH,
    },
  },
  {
    name: "create_knowledge_region",
    family: "knowledge_region",
    scope: "knowledge-regions:write",
    summary:
      "Create a knowledge region. Send protocol_ids. Uncertain Systems prepares simulated data. Optional AI-use catalog.",
    rest: {
      method: "POST",
      path: KNOWLEDGE_REGION_API_BASE,
    },
  },
  {
    name: "get_knowledge_region",
    family: "knowledge_region",
    scope: "knowledge-regions:read",
    summary:
      "Read one knowledge region: protocols, AI-use catalog, and samples (no vectors, no clusters).",
    rest: {
      method: "GET",
      path: `${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}`,
    },
  },
  {
    name: "update_knowledge_region",
    family: "knowledge_region",
    scope: "knowledge-regions:write",
    summary: "Rename a knowledge region.",
    rest: {
      method: "PATCH",
      path: `${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}`,
    },
  },
  {
    name: "delete_knowledge_region",
    family: "knowledge_region",
    scope: "knowledge-regions:write",
    summary: "Delete a knowledge region and its simulation children.",
    rest: {
      method: "DELETE",
      path: `${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}`,
    },
  },
  {
    name: "simulate_knowledge_region",
    family: "knowledge_region",
    scope: "knowledge-regions:write",
    summary:
      "Add Uncertain Systems simulated samples or AI-use samples to an existing knowledge region.",
    rest: {
      method: "POST",
      path: `${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}/simulation`,
    },
  },
  {
    name: "get_knowledge_region_job",
    family: "knowledge_region",
    scope: "knowledge-regions:read",
    summary: "Read a knowledge-region simulation job.",
    rest: {
      method: "GET",
      path: `${KNOWLEDGE_REGION_JOBS_API_PATH}/{job_id}`,
    },
  },
  {
    name: "list_activity_commands",
    family: "protocol",
    scope: "activities:read",
    summary: "List command invocations for one activity, one page at a time.",
    rest: {
      method: "GET",
      path: `${PROTOCOL_API_BASE}/{protocol_id}/commands`,
    },
  },
  {
    name: "create_launch",
    family: "protocol",
    scope: "launches:write",
    summary: "Mint a one-time signed launch URL for an author, user, or reviewer.",
    rest: {
      method: "POST",
      path: "/api/v3/launches",
    },
  },
  {
    name: "get_launch_result",
    family: "protocol",
    scope: "launches:read",
    summary:
      "Read completions for an activity and external user. result is the latest; runs lists every completion.",
    rest: {
      method: "GET",
      path: "/api/v3/launches/results",
    },
  },
  {
    name: "delete_person",
    family: "protocol",
    scope: "launches:write",
    summary:
      "Permanently delete one person's Uncertain Systems app data in this organization, across every activity, keyed by external_user_id.",
    rest: {
      method: "DELETE",
      path: PEOPLE_API_BASE,
    },
  },
  {
    name: "list_api_keys",
    family: "protocol",
    scope: "org:write",
    summary: "List organization API keys. The secret is not returned again.",
    rest: {
      method: "GET",
      path: "/api/v3/pow/keys",
    },
  },
  {
    name: "create_api_key",
    family: "protocol",
    scope: "org:write",
    summary: "Create an organization API key. The secret is returned once.",
    rest: {
      method: "POST",
      path: "/api/v3/pow/keys",
    },
  },
  {
    name: "revoke_api_key",
    family: "protocol",
    scope: "org:write",
    summary: "Revoke an organization API key.",
    rest: {
      method: "DELETE",
      path: "/api/v3/pow/keys/{id}",
    },
  },
  {
    name: "update_api_key_scopes",
    family: "protocol",
    scope: "org:write",
    summary: "Replace the scopes on an organization API key.",
    rest: {
      method: "PATCH",
      path: "/api/v3/pow/keys/{id}/scopes",
    },
  },
] as const satisfies readonly AgentToolSurfaceEntry[];

/**
 * Leftover REST twins still on disk for the sweep. Documented in OpenAPI so
 * every /api/v3 route is covered. Not MCP tools and not the professor journey.
 */
export const AGENT_COMPAT_REST_SURFACE = [
  {
    name: "generate_protocol_unsys_seed",
    family: "protocol",
    scope: "protocols:write",
    summary:
      "Not on the professor journey. The uncertainty tree is generated by the service. Use get_protocol_uncertainty_tree to view it.",
    rest: {
      method: "POST" as const,
      path: FLOW_UNSYS_SEED_API_PATH,
    },
  },
  {
    name: "get_knowledge_region_run",
    family: "knowledge_region",
    scope: "knowledge-regions:read",
    summary:
      "Not on the professor journey. Class-level readings are get_protocol_class_readings.",
    rest: {
      method: "GET" as const,
      path: `${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}/runs/{run_id}`,
    },
  },
  {
    name: "get_knowledge_region_candidate",
    family: "knowledge_region",
    scope: "knowledge-regions:read",
    summary:
      "Not on the professor journey. Class-level readings are get_protocol_class_readings (Reference Proximity, Mental Model Maturity, AI use, Skills Model).",
    rest: {
      method: "GET" as const,
      path: `${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}/candidates/{candidate_id}`,
    },
  },
  {
    name: "get_knowledge_region_uncertainty_model",
    family: "knowledge_region",
    scope: "knowledge-regions:read",
    summary:
      "Not on the professor journey. View the service-generated tree with get_protocol_uncertainty_tree.",
    rest: {
      method: "GET" as const,
      path: `${KNOWLEDGE_REGION_API_BASE}/{knowledge_region_id}/candidates/{candidate_id}/uncertainty-model`,
    },
  },
] as const satisfies readonly AgentToolSurfaceEntry[];

export type AgentToolName = (typeof AGENT_TOOL_SURFACE)[number]["name"];

export function agentToolNames(): AgentToolName[] {
  return AGENT_TOOL_SURFACE.map((t) => t.name);
}

export function agentToolsByFamily(family: PublicAgentApiFamily): AgentToolSurfaceEntry[] {
  return AGENT_TOOL_SURFACE.filter((tool) => tool.family === family);
}

/** Historical guest-link mint — not public agent tools. */
export const KNOWLEDGE_LINK_MINT_TOOL_NAMES = [
  "create_tap_link",
  "list_tap_links",
] as const;

export const KNOWLEDGE_LINK_MINT_PATH_FRAGMENTS = [
  "tap-links",
  "ile-links",
] as const;

export const STANDARD_SKILL_DOCUMENTED_TOOL_NAMES = AGENT_TOOL_SURFACE.map(
  (tool) => tool.name,
) as readonly AgentToolName[];

export function isKnowledgeLinkMintToolName(name: string): boolean {
  return (KNOWLEDGE_LINK_MINT_TOOL_NAMES as readonly string[]).includes(name);
}

export function agentToolSurfaceForWorkspace(_kind?: unknown): AgentToolSurfaceEntry[] {
  return [...AGENT_TOOL_SURFACE];
}

export function skillDocumentedToolsForWorkspace(kind: unknown): AgentToolSurfaceEntry[] {
  return agentToolSurfaceForWorkspace(kind);
}

export function formatSkillMcpToolList(kind: unknown): string {
  return skillDocumentedToolsForWorkspace(kind)
    .map((t) => t.name)
    .join(", ");
}

export function textExposesKnowledgeLinkMint(text: string): boolean {
  const hay = text.toLowerCase();
  return (
    KNOWLEDGE_LINK_MINT_TOOL_NAMES.some((n) => hay.includes(n.toLowerCase())) ||
    KNOWLEDGE_LINK_MINT_PATH_FRAGMENTS.some((p) => hay.includes(p))
  );
}


