import type { SupabaseClient } from "@supabase/supabase-js";
import type { ApiKeyScope, AuthContext } from "../types";
import { hasScope } from "../auth";

export const MCP_PROOF_OF_WORK_PROTOCOL_VERSION = "2025-03-26";
export const MCP_PROOF_OF_WORK_SERVER_NAME = "uncertain-systems";
export const MCP_PROOF_OF_WORK_SERVER_VERSION = "1.3.0";

export const MCP_PROOF_OF_WORK_SERVER_INSTRUCTIONS = `Uncertain Systems public agent MCP: knowledge verification protocols and knowledge regions with REST parity.

Every tool requires organization_id (the org to target; users belong to multiple orgs). REST: query organization_id, JSON body, or header X-Organization-Id.

Create, list, update, and delete knowledge verification protocols. REST: /api/v3/protocols.
Author sources on create_protocol / update_protocol (choose one): challenge (The Protocol Challenge; optional exact_problem_on_canvas), artifacts/files (challenge generated when a learner opens; generate_problem_on_open), or opening_canvas_scene. Also answers_model_seed / uncertainty_model (custom tree with weights, or generate_unsys), optional commands / side_panel (Extended Commands; recorded, never graded), enforced_channels. Board Mermaid snapshots are always recorded.
Do not send kind. Create and list reject solve, calibration, calibrate, learn, mapping, and map.
Upload context files with upload_protocol_file. Generate the Unsys model with generate_protocol_unsys_seed.
Mint a public launch URL with get_protocol_url. Pass identity (or id) to prepopulate the participant ID so the protocol does not ask for it.
Labeled extra URLs: list_protocol_links, create_protocol_link, delete_protocol_link.
Mint prepare_protocol_board and return the /prepare/{token} URL to a human so they can draw the starting board. Do not invent board pixels.

Protocol settings: list_protocol_settings, create_protocol_setting, get_protocol_setting, update_protocol_setting, delete_protocol_setting, upload_protocol_setting_asset, preview_protocol_setting. Style/preset/stills are accepted and stored, then ignored on hosted screens. Canvas logo: get_account, update_account.

Knowledge Regions are a separate family. REST: /api/v3/knowledge-regions.
Call get_knowledge_region_options for wizard fields (protocols, Uncertain Systems simulation catalog, AI-use catalog, sample bounds), then create_knowledge_region with name and protocol_ids. Uncertain Systems prepares simulated data. Optional samples_per_strategy, include_human_data, ai_use_catalog_ids, samples_per_ai_use. Do not send custom_strategies or professor/user-defined groups.
List/read/rename/delete with list_knowledge_regions, get_knowledge_region, update_knowledge_region, delete_knowledge_region.
Add more samples with simulate_knowledge_region. Poll create jobs with get_knowledge_region_job.
Retrieve data with get_knowledge_region (protocols, AI-use catalog, samples), get_knowledge_region_run (stored record), get_knowledge_region_candidate, and get_knowledge_region_uncertainty_model. Product readings: distance to the professor's reference, how the work develops, and how the learner used AI.

Embeddings host (separate Bearer REST, not MCP): POST/GET /v1/problems/{id}/reference-embeddings (alias /references), GET/POST /v1/problems/{id}/uncertainty-tree, POST /v1/problems/{id}/distance (response sections reference_embeddings and uncertainty_tree). Call them reference embeddings, not reference solutions. Still supported: POST /v1/signals/tree-mismatch, POST /v1/uncertainty-models, GET /v1/uncertainty-models/{id}.

Proof of work is recorded in the product UI.

Authorize with Authorization: Bearer <api_key or OAuth token> on POST /api/mcp.`;

export { MCP_EVIDENCE_TOOLS } from "./evidence-tools";

export type McpProofOfWorkToolContext = {
  auth: AuthContext;
  supabase: SupabaseClient;
  origin: string;
};

export function textToolResult(value: unknown) {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
  };
}

export async function evidenceToolResult(
  value: Record<string, unknown>,
  _meta?: { endpoint?: string },
) {
  return textToolResult(value);
}

export function stringArg(args: Record<string, unknown>, name: string) {
  const value = args[name];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function boundedInt(value: unknown, fallback: number, min: number, max: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(Math.trunc(parsed), min), max);
}

export function requireScope(scopes: ApiKeyScope[], scope: ApiKeyScope) {
  if (!hasScope(scopes, scope)) {
    throw new Error(`This tool requires the ${scope} scope on your API key or OAuth token.`);
  }
}
