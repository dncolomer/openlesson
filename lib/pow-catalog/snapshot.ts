import snapshotJson from "./pow-v1.snapshot.json";

export type PowCatalogDelivery =
  | "on-submit"
  | "gesture-end"
  | "batched"
  | "immediate"
  | "periodic"
  | "embed-time"
  | "first-periodic-end";

export type PowCatalogPrivacy = "behavioral-only" | "content-included";

export type PowCatalogFieldSpec = {
  name: string;
  type: string;
  notes?: string;
};

export type PowCatalogSizeCaps = {
  payload_bytes?: number;
  payload_nodes?: number;
  per_session?: number;
  request_snapshot_bytes?: number;
};

export type PowCatalogEventKind = {
  kind: string;
  type: string;
  tool_name: string | null;
  tool_action: string | null;
  required_fields: PowCatalogFieldSpec[];
  optional_fields: PowCatalogFieldSpec[];
  notes: string;
  trigger: string;
  delivery: PowCatalogDelivery;
  privacy: PowCatalogPrivacy;
  size_caps?: PowCatalogSizeCaps;
};

export type PowCatalogSnapshot = {
  version: string;
  catalog_revision: number;
  notes: string;
  event_kinds: PowCatalogEventKind[];
  accepted_by_models: string[];
};

export const POW_V1_SNAPSHOT = snapshotJson as PowCatalogSnapshot;

export const POW_CATALOG_VERSION = POW_V1_SNAPSHOT.version as "pow-v1";
export type PowCatalogVersion = typeof POW_CATALOG_VERSION;

export const POW_CATALOG_REVISION = POW_V1_SNAPSHOT.catalog_revision;

export function listPowCatalogKinds(): readonly PowCatalogEventKind[] {
  return POW_V1_SNAPSHOT.event_kinds;
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Match a row to a vendored catalog kind. Same rules as the embeddings host. */
export function matchPowCatalogKind(row: {
  type?: unknown;
  tool_name?: unknown;
  tool_action?: unknown;
}): PowCatalogEventKind | null {
  const type = textOf(row.type) || "tool";
  const toolName = textOf(row.tool_name) || null;
  const toolAction = textOf(row.tool_action) || null;
  const kinds = POW_V1_SNAPSHOT.event_kinds.filter((kind) => kind.type === type);
  const exact = kinds.find(
    (kind) => kind.tool_name === toolName && kind.tool_action && kind.tool_action === toolAction,
  );
  if (exact) return exact;
  const named = kinds.find((kind) => kind.tool_name === toolName && kind.tool_action === null);
  if (named) return named;
  return kinds.find((kind) => kind.tool_name === null) ?? null;
}
