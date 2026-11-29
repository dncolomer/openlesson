import { createPrivateToken, hashPrivateToken } from "@/lib/private-token";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { INTERFACE_TOKENS_TABLE } from "@/lib/core-tables";
import { ProtocolSettingsError } from "@/lib/organization/protocol-settings";
import { parseExpiresInHours } from "@/lib/organization/protocol-settings-write";

export const INTERFACE_TOKEN_KINDS = ["prepare_board", "settings_preview"] as const;
export type InterfaceTokenKind = (typeof INTERFACE_TOKEN_KINDS)[number];

export type InterfaceTokenRecord = {
  id: string;
  kind: InterfaceTokenKind;
  organizationId: string;
  protocolId: string | null;
  protocolSettingId: string | null;
  expiresAt: string;
  createdByApiKeyId: string | null;
  createdAt: string;
};

const STORE = "__openlessonInterfaceTokensStore";

type StoreGlobal = {
  memory: Array<InterfaceTokenRecord & { tokenHash: string }>;
  backend: "unknown" | "supabase" | "memory";
};

function storeGlobal(): StoreGlobal {
  const scope = globalThis as typeof globalThis & { [STORE]?: StoreGlobal };
  if (!scope[STORE]) scope[STORE] = { memory: [], backend: "unknown" };
  return scope[STORE];
}

export function resetInterfaceTokensStore(
  backend: "unknown" | "memory" = "unknown",
): void {
  const store = storeGlobal();
  store.memory = [];
  store.backend = backend;
}

async function resolveBackend(): Promise<"supabase" | "memory"> {
  const store = storeGlobal();
  if (store.backend !== "unknown") return store.backend;
  if (!isSupabaseAdminConfigured()) {
    store.backend = "memory";
    return store.backend;
  }
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from(INTERFACE_TOKENS_TABLE).select("id").limit(1);
    store.backend = error ? "memory" : "supabase";
  } catch {
    store.backend = "memory";
  }
  return store.backend;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseKind(value: unknown): InterfaceTokenKind | null {
  const kind = text(value);
  return INTERFACE_TOKEN_KINDS.includes(kind as InterfaceTokenKind)
    ? (kind as InterfaceTokenKind)
    : null;
}

function mapRow(row: Record<string, unknown>): InterfaceTokenRecord | null {
  const id = text(row.id);
  const kind = parseKind(row.kind);
  const organizationId = text(row.organization_id ?? row.organizationId);
  const expiresAt = text(row.expires_at ?? row.expiresAt);
  if (!id || !kind || !organizationId || !expiresAt) return null;
  return {
    id,
    kind,
    organizationId,
    protocolId: text(row.protocol_id ?? row.protocolId) || null,
    protocolSettingId: text(row.protocol_setting_id ?? row.protocolSettingId) || null,
    expiresAt,
    createdByApiKeyId: text(row.created_by_api_key_id ?? row.createdByApiKeyId) || null,
    createdAt: text(row.created_at ?? row.createdAt) || new Date().toISOString(),
  };
}

export function interfaceTokenPath(kind: InterfaceTokenKind, token: string): string {
  const encoded = encodeURIComponent(token);
  return kind === "prepare_board" ? `/prepare/${encoded}` : `/preview/${encoded}`;
}

export function interfaceTokenUrl(
  origin: string,
  kind: InterfaceTokenKind,
  token: string,
): string {
  const base = String(origin || "").replace(/\/$/, "");
  return `${base}${interfaceTokenPath(kind, token)}`;
}

export async function mintInterfaceToken(input: {
  kind: InterfaceTokenKind;
  organizationId: string;
  protocolId?: string | null;
  protocolSettingId?: string | null;
  createdByApiKeyId?: string | null;
  expiresInHours?: unknown;
}): Promise<{ token: string; record: InterfaceTokenRecord }> {
  const organizationId = text(input.organizationId);
  if (!organizationId) throw new ProtocolSettingsError(400, "organization_id is required");
  const hours = parseExpiresInHours(input.expiresInHours, 24);
  const expiresAt = new Date(Date.now() + hours * 3600_000).toISOString();
  const createdAt = new Date().toISOString();
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `it_${Math.random().toString(36).slice(2, 12)}`;
  const token = createPrivateToken();
  const tokenHash = hashPrivateToken(token);
  const record: InterfaceTokenRecord = {
    id,
    kind: input.kind,
    organizationId,
    protocolId: text(input.protocolId) || null,
    protocolSettingId: text(input.protocolSettingId) || null,
    expiresAt,
    createdByApiKeyId: text(input.createdByApiKeyId) || null,
    createdAt,
  };
  if ((await resolveBackend()) === "memory") {
    storeGlobal().memory = [...storeGlobal().memory, { ...record, tokenHash }];
    return { token, record };
  }
  const supabase = createAdminClient();
  const { error } = await supabase.from(INTERFACE_TOKENS_TABLE).insert({
    id: record.id,
    kind: record.kind,
    organization_id: record.organizationId,
    protocol_id: record.protocolId,
    protocol_setting_id: record.protocolSettingId,
    token_hash: tokenHash,
    expires_at: record.expiresAt,
    created_by_api_key_id: record.createdByApiKeyId,
    created_at: record.createdAt,
  });
  if (error) throw new ProtocolSettingsError(500, error.message || "Failed to mint interface token");
  return { token, record };
}

export async function getInterfaceTokenByRaw(
  token: string,
): Promise<InterfaceTokenRecord | null> {
  const raw = text(token);
  if (!raw) return null;
  const tokenHash = hashPrivateToken(raw);
  if ((await resolveBackend()) === "memory") {
    const row = storeGlobal().memory.find((item) => item.tokenHash === tokenHash) ?? null;
    if (!row) return null;
    if (Date.parse(row.expiresAt) <= Date.now()) return null;
    return row;
  }
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from(INTERFACE_TOKENS_TABLE)
      .select("*")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (error || !data) return null;
    const mapped = mapRow(data as Record<string, unknown>);
    if (!mapped) return null;
    if (Date.parse(mapped.expiresAt) <= Date.now()) return null;
    return mapped;
  } catch {
    return null;
  }
}
