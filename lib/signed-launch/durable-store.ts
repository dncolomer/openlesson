import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/**
 * Durable signed-launch rows and outbound webhook events.
 * Tests stay on process memory. Production uses Postgres, and falls back to
 * memory with a warning only when the migration has not been applied yet.
 */

export type SignedLaunchRecord = {
  jti: string;
  organizationId: string;
  role: string;
  externalUserId: string;
  externalContextId: string;
  activityId: string | null;
  returnUrl: string | null;
  webhookUrl: string | null;
  webhookSecret: string;
  expiresAtMs: number;
  consumedAtMs: number | null;
};

export type WebhookEventRow = {
  id: string;
  organizationId: string | null;
  event: string;
  idempotencyKey: string;
  url: string;
  secret: string;
  body: string;
  status: "pending" | "delivered" | "failed";
  attempts: number;
  nextAttemptAtMs: number;
  lastStatusCode: number | null;
  lastError: string | null;
};

type QueryResult<T> = { data: T | null; error: { message: string; code?: string } | null };

type LooseFilter = {
  eq: (column: string, value: unknown) => LooseFilter;
  is: (column: string, value: null) => LooseFilter;
  gt: (column: string, value: string) => LooseFilter;
  lte: (column: string, value: string) => LooseFilter;
  order: (column: string, options: { ascending: boolean }) => LooseFilter;
  limit: (n: number) => LooseFilter;
  select: (columns: string) => LooseFilter;
  maybeSingle: () => Promise<QueryResult<Record<string, unknown>>>;
  then: PromiseLike<QueryResult<Record<string, unknown>[]>>["then"];
};

type LooseTable = {
  insert: (row: Record<string, unknown>) => Promise<{ error: { message: string; code?: string } | null }>;
  update: (row: Record<string, unknown>) => LooseFilter;
  select: (columns: string) => LooseFilter;
};

const records = new Map<string, SignedLaunchRecord>();
const events = new Map<string, WebhookEventRow>();

export function resetDurableIntegrationStore(): void {
  records.clear();
  events.clear();
}

export function deleteDurableRecordsForExternalUser(input: {
  organizationId: string;
  externalUserId: string;
  identities: readonly string[];
}): { signedLaunchTokens: number; webhookEvents: number } {
  const organizationId = String(input.organizationId || "").trim();
  const externalUserId = String(input.externalUserId || "").trim();
  let signedLaunchTokens = 0;
  for (const [jti, row] of [...records.entries()]) {
    if (row.organizationId === organizationId && row.externalUserId === externalUserId) {
      records.delete(jti);
      signedLaunchTokens += 1;
    }
  }
  let webhookEvents = 0;
  for (const [key, row] of [...events.entries()]) {
    if (row.organizationId && row.organizationId !== organizationId) continue;
    let matches = false;
    try {
      const parsed = JSON.parse(row.body) as Record<string, unknown>;
      const external = String(parsed.external_user_id || parsed.externalUserId || "").trim();
      const identity = String(parsed.identity || "").trim();
      matches =
        (Boolean(external) && external === externalUserId) ||
        (Boolean(identity) && input.identities.includes(identity));
    } catch {
      matches = false;
    }
    if (!matches) continue;
    events.delete(key);
    webhookEvents += 1;
  }
  return { signedLaunchTokens, webhookEvents };
}

export function durableDatabaseEnabled(): boolean {
  if (process.env.NODE_ENV === "test" && process.env.SIGNED_LAUNCH_USE_DB !== "1") return false;
  return isSupabaseAdminConfigured();
}

function missingTable(error: { message: string; code?: string } | null): boolean {
  const message = String(error?.message || "");
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table/i.test(message)
  );
}

async function table(name: string): Promise<LooseTable | null> {
  if (!durableDatabaseEnabled()) return null;
  const { createAdminClient } = await import("@/lib/supabase/admin");
  return (createAdminClient() as unknown as { from: (n: string) => LooseTable }).from(name);
}

export function randomWebhookSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const body = Buffer.from(bytes).toString("base64url");
  return `whsec_${body}`;
}

export async function saveSignedLaunchRecord(row: SignedLaunchRecord): Promise<void> {
  const db = await table("signed_launch_tokens");
  if (!db) {
    records.set(row.jti, { ...row });
    return;
  }
  const { error } = await db.insert({
    jti: row.jti,
    organization_id: row.organizationId,
    role: row.role,
    external_user_id: row.externalUserId,
    external_context_id: row.externalContextId,
    activity_id: row.activityId,
    return_url: row.returnUrl,
    webhook_url: row.webhookUrl,
    webhook_secret: row.webhookSecret,
    expires_at: new Date(row.expiresAtMs).toISOString(),
    consumed_at: null,
  });
  if (error && missingTable(error)) {
    console.warn(
      "[signed-launch] signed_launch_tokens is missing; using process memory until the migration is applied",
    );
    records.set(row.jti, { ...row });
    return;
  }
  if (error) throw new Error(error.message);
}

export async function readSignedLaunchRecord(jti: string): Promise<SignedLaunchRecord | null> {
  const id = String(jti || "").trim();
  if (!id) return null;
  const db = await table("signed_launch_tokens");
  if (!db) return records.get(id) || null;
  const { data, error } = await db
    .select(
      "jti, organization_id, role, external_user_id, external_context_id, activity_id, return_url, webhook_url, webhook_secret, expires_at, consumed_at",
    )
    .eq("jti", id)
    .maybeSingle();
  if (error && missingTable(error)) return records.get(id) || null;
  if (error || !data) return null;
  return {
    jti: String(data.jti || ""),
    organizationId: String(data.organization_id || ""),
    role: String(data.role || ""),
    externalUserId: String(data.external_user_id || ""),
    externalContextId: String(data.external_context_id || ""),
    activityId: data.activity_id ? String(data.activity_id) : null,
    returnUrl: data.return_url ? String(data.return_url) : null,
    webhookUrl: data.webhook_url ? String(data.webhook_url) : null,
    webhookSecret: String(data.webhook_secret || ""),
    expiresAtMs: Date.parse(String(data.expires_at || "")),
    consumedAtMs: data.consumed_at ? Date.parse(String(data.consumed_at)) : null,
  };
}

/** Atomic single use. `replay` is HTTP 410. `missing` is a legacy token with no row. */
export async function consumeSignedLaunchRecord(
  jti: string,
  now = Date.now(),
): Promise<"ok" | "replay" | "expired" | "missing"> {
  const id = String(jti || "").trim();
  if (!id) return "missing";
  const db = await table("signed_launch_tokens");
  if (!db) return consumeMemory(id, now);
  const updated = await db
    .update({ consumed_at: new Date(now).toISOString() })
    .eq("jti", id)
    .is("consumed_at", null)
    .gt("expires_at", new Date(now).toISOString())
    .select("jti")
    .maybeSingle();
  if (updated.error && missingTable(updated.error)) return consumeMemory(id, now);
  if (updated.error) throw new Error(updated.error.message);
  if (updated.data?.jti) return "ok";
  const existing = await readSignedLaunchRecord(id);
  if (!existing) return "missing";
  if (existing.consumedAtMs == null && existing.expiresAtMs <= now) return "expired";
  return "replay";
}

function consumeMemory(id: string, now: number): "ok" | "replay" | "expired" | "missing" {
  const row = records.get(id);
  if (!row) return "missing";
  if (row.consumedAtMs != null) return "replay";
  if (row.expiresAtMs <= now) return "expired";
  row.consumedAtMs = now;
  records.set(id, row);
  return "ok";
}

export async function insertWebhookEvent(row: WebhookEventRow): Promise<"inserted" | "exists"> {
  const db = await table("outbound_webhook_events");
  if (!db) {
    if (events.has(row.idempotencyKey)) return "exists";
    events.set(row.idempotencyKey, { ...row });
    return "inserted";
  }
  const { error } = await db.insert({
    id: row.id,
    organization_id: row.organizationId,
    event: row.event,
    idempotency_key: row.idempotencyKey,
    url: row.url,
    secret: row.secret,
    body: row.body,
    status: row.status,
    attempts: row.attempts,
    next_attempt_at: new Date(row.nextAttemptAtMs).toISOString(),
    last_status_code: row.lastStatusCode,
    last_error: row.lastError,
  });
  if (error && missingTable(error)) {
    console.warn(
      "[signed-launch] outbound_webhook_events is missing; using process memory until the migration is applied",
    );
    if (events.has(row.idempotencyKey)) return "exists";
    events.set(row.idempotencyKey, { ...row });
    return "inserted";
  }
  if (error && (error.code === "23505" || /duplicate|unique/i.test(error.message))) return "exists";
  if (error) throw new Error(error.message);
  return "inserted";
}

export async function readWebhookEvent(idempotencyKey: string): Promise<WebhookEventRow | null> {
  const key = String(idempotencyKey || "").trim();
  if (!key) return null;
  const db = await table("outbound_webhook_events");
  if (!db) return events.get(key) || null;
  const { data, error } = await db
    .select(
      "id, organization_id, event, idempotency_key, url, secret, body, status, attempts, next_attempt_at, last_status_code, last_error",
    )
    .eq("idempotency_key", key)
    .maybeSingle();
  if (error && missingTable(error)) return events.get(key) || null;
  if (error || !data) return null;
  return eventFromRow(data);
}

export async function updateWebhookEvent(row: WebhookEventRow): Promise<void> {
  const db = await table("outbound_webhook_events");
  if (!db) {
    events.set(row.idempotencyKey, { ...row });
    return;
  }
  const updated = await db
    .update({
      status: row.status,
      attempts: row.attempts,
      next_attempt_at: new Date(row.nextAttemptAtMs).toISOString(),
      last_status_code: row.lastStatusCode,
      last_error: row.lastError,
      delivered_at: row.status === "delivered" ? new Date().toISOString() : null,
    })
    .eq("idempotency_key", row.idempotencyKey)
    .select("id")
    .maybeSingle();
  if (updated.error && missingTable(updated.error)) {
    events.set(row.idempotencyKey, { ...row });
  }
}

export async function listDueWebhookEvents(now: number, limit: number): Promise<WebhookEventRow[]> {
  const db = await table("outbound_webhook_events");
  if (!db) {
    return [...events.values()]
      .filter((row) => row.status === "pending" && row.nextAttemptAtMs <= now)
      .slice(0, limit);
  }
  const listed = (await db
    .select(
      "id, organization_id, event, idempotency_key, url, secret, body, status, attempts, next_attempt_at, last_status_code, last_error",
    )
    .eq("status", "pending")
    .lte("next_attempt_at", new Date(now).toISOString())
    .order("next_attempt_at", { ascending: true })
    .limit(limit)) as QueryResult<Record<string, unknown>[]>;
  if (listed.error && missingTable(listed.error)) {
    return [...events.values()]
      .filter((row) => row.status === "pending" && row.nextAttemptAtMs <= now)
      .slice(0, limit);
  }
  if (listed.error || !listed.data) return [];
  return listed.data.map(eventFromRow);
}

function eventFromRow(data: Record<string, unknown>): WebhookEventRow {
  const status = String(data.status || "pending");
  return {
    id: String(data.id || ""),
    organizationId: data.organization_id ? String(data.organization_id) : null,
    event: String(data.event || ""),
    idempotencyKey: String(data.idempotency_key || ""),
    url: String(data.url || ""),
    secret: String(data.secret || ""),
    body: String(data.body || ""),
    status: status === "delivered" || status === "failed" ? status : "pending",
    attempts: Number(data.attempts || 0),
    nextAttemptAtMs: Date.parse(String(data.next_attempt_at || "")) || 0,
    lastStatusCode: data.last_status_code == null ? null : Number(data.last_status_code),
    lastError: data.last_error ? String(data.last_error) : null,
  };
}
