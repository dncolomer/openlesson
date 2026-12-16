/**
 * Dual persist for region-simulation samples: embedding bag + TAP-shaped PoW.
 * session_id stays null. Inspect matches metadata.tap_session_id.
 */

import { POW_MODEL_VERSION } from "@/lib/core-data-model";
import { POW_CATALOG_VERSION } from "@/lib/pow-catalog";
import { isUuid } from "@/lib/domain/types";
import type { FlowPowRow } from "@/lib/flow-embedding";
import { persistCompletedFlowEmbedding, type StoredFlowEmbedding } from "@/lib/flow-embedding-store";
import { insertWorkspaceProofOfWorkRow, PROOF_OF_WORK_SELECT_WITH_PAYLOAD } from "@/lib/pow-api/proof-of-work";
import { hydrateProofRowsForEmbedding } from "@/lib/flow-embedding-pow-hydrate-server";
import { REGION_SIMULATION_SOURCE } from "@/lib/regions/region-simulation";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { FlowKind } from "@/lib/flow-embedding";
import type { SessionBranchModel } from "@/lib/session-branch-model";

export function applyProofOfWorkRunIdFilter<T>(query: T, runId: string): T {
  const id = String(runId || "").trim();
  if (!id) return query;
  const next = query as {
    or: (filter: string) => T;
    contains: (col: string, value: Record<string, unknown>) => T;
  };
  if (isUuid(id)) {
    return next.or(`session_id.eq.${id},metadata->>tap_session_id.eq.${id}`);
  }
  return next.contains("metadata", { tap_session_id: id });
}

const EMBEDDING_POW_SELECT = `${PROOF_OF_WORK_SELECT_WITH_PAYLOAD}`;

/** Catalog rows already uploaded for a public verification run, ready to pack into Path raw. */
export async function listProofOfWorkForRun(runId: string): Promise<FlowPowRow[]> {
  if (!supabaseConfigured()) return [];
  const id = String(runId || "").trim();
  if (!id) return [];
  const supabase = createAdminClient();
  let query = supabase
    .from("proof_of_work")
    .select(EMBEDDING_POW_SELECT)
    .order("timestamp_ms", { ascending: true })
    .limit(400);
  query = applyProofOfWorkRunIdFilter(query, id);
  const { data, error } = await query;
  if (error || !data) return [];
  return hydrateProofRowsForEmbedding(data as Record<string, unknown>[]);
}

const supabaseConfigured = isSupabaseAdminConfigured;

export async function persistRegionSimulationProof(input: {
  ownerUserId: string;
  runId: string;
  family: "exploration" | "ai_use";
  pow: readonly FlowPowRow[];
}): Promise<number> {
  if (!supabaseConfigured()) return 0;
  const ownerUserId = String(input.ownerUserId || "").trim();
  const runId = String(input.runId || "").trim();
  if (!ownerUserId || !runId) return 0;
  const supabase = createAdminClient();
  let written = 0;
  for (let index = 0; index < input.pow.length; index += 1) {
    const row = input.pow[index]!;
    const payload = {
      type: row.type,
      tool_name: row.tool_name,
      tool_action: row.tool_action,
      timestamp_ms: row.timestamp_ms,
      payload: row.payload ?? null,
      metadata: row.metadata ?? null,
    };
    const { error } = await insertWorkspaceProofOfWorkRow(supabase, {
      session_id: null,
      user_id: ownerUserId,
      proof_of_work_type: "tool",
      pow_model_version: POW_MODEL_VERSION,
      pow_catalog_version: POW_CATALOG_VERSION,
      file_name: `${runId}-${index}.json`,
      mime_type: "application/json",
      file_size: Buffer.byteLength(JSON.stringify(payload), "utf8"),
      xai_file_id: null,
      payload,
      timestamp_ms: row.timestamp_ms ?? index,
      chunk_index: index,
      tool_name: row.tool_name || "canvas",
      tool_action: row.tool_action || "scene",
      metadata: {
        ...(row.metadata && typeof row.metadata === "object" ? row.metadata : {}),
        tap_session_id: runId,
        origin: REGION_SIMULATION_SOURCE,
        family: input.family,
      },
    });
    if (!error) written += 1;
  }
  return written;
}

export async function persistRegionSimulationSample(input: {
  ownerUserId: string;
  flowKind: FlowKind;
  flowId: string;
  runId: string;
  identity: string;
  linkLabel?: string | null;
  family: "exploration" | "ai_use";
  model: SessionBranchModel;
  sequence: readonly string[];
  pow: readonly FlowPowRow[];
}): Promise<StoredFlowEmbedding> {
  const stored = await persistCompletedFlowEmbedding({
    ownerUserId: input.ownerUserId,
    flowKind: input.flowKind,
    flowId: input.flowId,
    runId: input.runId,
    identity: input.identity,
    source: REGION_SIMULATION_SOURCE,
    linkLabel: input.linkLabel,
    model: input.model,
    sequence: input.sequence,
    pow: input.pow,
    audioEnforced: false,
  });
  try {
    await persistRegionSimulationProof({
      ownerUserId: input.ownerUserId,
      runId: input.runId,
      family: input.family,
      pow: input.pow,
    });
  } catch {
    /* embedding already stored */
  }
  return stored;
}
