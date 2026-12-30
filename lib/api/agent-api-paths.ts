/**
 * Public agent REST families (v3):
 *   - Embeddable Knowledge Verification Protocols `/api/v3/protocols`
 *   - Knowledge Regions `/api/v3/knowledge-regions`
 *   - Protocol Settings `/api/v3/protocol-settings`
 *
 * API-key CRUD: Bearer `/api/v3/pow/keys`.
 */

export const PROTOCOL_API_BASE = "/api/v3/protocols" as const;
export const PROTOCOL_SETTINGS_API_BASE = "/api/v3/protocol-settings" as const;
export const FLOW_API_BASE = PROTOCOL_API_BASE;
export const FLOW_UNSYS_SEED_API_PATH = `${PROTOCOL_API_BASE}/unsys-seed` as const;
export const CATALOG_PROBLEMS_API_PATH = "/api/v3/catalog/problems" as const;
export const CATALOG_TAGS_API_PATH = "/api/v3/catalog/tags" as const;
export const PROTOCOL_VERSIONS_API_PATH =
  `${PROTOCOL_API_BASE}/{protocol_id}/versions` as const;
export const PROTOCOL_PREPARE_PROBLEM_API_PATH =
  `${PROTOCOL_API_BASE}/{protocol_id}/prepare-problem` as const;
export const PROTOCOL_UNCERTAINTY_TREE_API_PATH =
  `${PROTOCOL_API_BASE}/{protocol_id}/uncertainty-tree` as const;
export const PROTOCOL_CLASS_READINGS_API_PATH =
  `${PROTOCOL_API_BASE}/{protocol_id}/readings` as const;
export const PROTOCOL_PEOPLE_API_PATH =
  `${PROTOCOL_API_BASE}/{protocol_id}/people` as const;
export const PROTOCOL_PERSON_API_PATH =
  `${PROTOCOL_API_BASE}/{protocol_id}/people/{external_user_id}` as const;
export const PROTOCOL_SIMULATION_API_PATH =
  `${PROTOCOL_API_BASE}/{protocol_id}/simulation` as const;
export const KNOWLEDGE_REGION_API_BASE = "/api/v3/knowledge-regions" as const;
export const KNOWLEDGE_REGION_OPTIONS_API_PATH =
  `${KNOWLEDGE_REGION_API_BASE}/options` as const;
export const KNOWLEDGE_REGION_JOBS_API_PATH =
  `${KNOWLEDGE_REGION_API_BASE}/jobs` as const;
export const POW_API_BASE = "/api/v3/pow" as const;
export const SIGNED_LAUNCH_API_BASE = "/api/v3/launches" as const;
export const PEOPLE_API_BASE = "/api/v3/people" as const;
export const ACCOUNT_API_BASE = "/api/v3/account" as const;

/** Public agent REST families. */
export const PUBLIC_AGENT_API_FAMILIES = ["protocol", "knowledge_region"] as const;
export type PublicAgentApiFamily = (typeof PUBLIC_AGENT_API_FAMILIES)[number];

export type AgentApiSurface = "protocol" | "knowledge_region" | "pow";

