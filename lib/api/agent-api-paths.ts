/**
 * Public agent REST families (v3):
 *   - Embeddable Knowledge Verification Protocols `/api/v3/protocols`
 *   - Knowledge Regions `/api/v3/knowledge-regions`
 *   - Protocol Settings `/api/v3/protocol-settings`
 *   - Account `/api/v3/account`
 *
 * API-key CRUD: Bearer `/api/v3/pow/keys`.
 */

export const PROTOCOL_API_BASE = "/api/v3/protocols" as const;
export const PROTOCOL_SETTINGS_API_BASE = "/api/v3/protocol-settings" as const;
export const FLOW_API_BASE = PROTOCOL_API_BASE;
export const FLOW_FILES_API_PATH = `${PROTOCOL_API_BASE}/files` as const;
export const FLOW_UNSYS_SEED_API_PATH = `${PROTOCOL_API_BASE}/unsys-seed` as const;
export const KNOWLEDGE_REGION_API_BASE = "/api/v3/knowledge-regions" as const;
export const KNOWLEDGE_REGION_OPTIONS_API_PATH =
  `${KNOWLEDGE_REGION_API_BASE}/options` as const;
export const KNOWLEDGE_REGION_JOBS_API_PATH =
  `${KNOWLEDGE_REGION_API_BASE}/jobs` as const;
export const ACCOUNT_API_BASE = "/api/v3/account" as const;
export const POW_API_BASE = "/api/v3/pow" as const;
export const SIGNED_LAUNCH_API_BASE = "/api/v3/launches" as const;

/** Public agent REST families. */
export const PUBLIC_AGENT_API_FAMILIES = ["protocol", "knowledge_region"] as const;
export type PublicAgentApiFamily = (typeof PUBLIC_AGENT_API_FAMILIES)[number];

export type AgentApiSurface = "protocol" | "knowledge_region" | "pow";

export function accountApiPath(baseUrl?: string | null): string {
  const base = (baseUrl || "").replace(/\/$/, "");
  return `${base}${ACCOUNT_API_BASE}`;
}
