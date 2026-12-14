import { normalizeWebhookUrl, webhookDestinationAllowed } from "@/lib/pow-api/tap-link-config";
import { recordSessionDelivery, type DeliveryState } from "@/lib/sessions/delivery-status";
import {
  insertWebhookEvent,
  listDueWebhookEvents,
  readWebhookEvent,
  updateWebhookEvent,
  type WebhookEventRow,
} from "@/lib/signed-launch/durable-store";
import { signedLaunchSignatureHeader } from "@/lib/signed-launch/token";

export const SIGNED_LAUNCH_SIGNATURE_HEADER = "x-uncertain-systems-signature";
export const SIGNED_LAUNCH_IDEMPOTENCY_HEADER = "Idempotency-Key";

const BACKOFF_MS = [0, 30_000, 120_000, 600_000, 3_600_000];
const MAX_ATTEMPTS = BACKOFF_MS.length;

export type SignedLaunchWebhookEvent = "activity.saved" | "activity.completed";

export type WebhookDeliveryStatus = "delivered" | "pending" | "failed" | "skipped";

export function sessionStateForWebhook(status: WebhookDeliveryStatus): DeliveryState {
  if (status === "delivered") return "posted";
  if (status === "pending") return "pending";
  if (status === "skipped") return "skipped";
  return "failed";
}

async function noteWebhookDelivery(row: WebhookEventRow): Promise<void> {
  if (row.event !== "activity.completed") return;
  let payload: { identity?: unknown; activity_id?: unknown } = {};
  try {
    payload = JSON.parse(row.body) as { identity?: unknown; activity_id?: unknown };
  } catch {
    return;
  }
  await recordSessionDelivery({
    identity: String(payload.identity || ""),
    flowId: String(payload.activity_id || ""),
    channel: "webhook",
    status: sessionStateForWebhook(row.status === "delivered" ? "delivered" : row.status),
  });
}

async function deliver(row: WebhookEventRow): Promise<WebhookEventRow> {
  const allowed = await webhookDestinationAllowed(row.url);
  if (!allowed) {
    return {
      ...row,
      status: "failed",
      attempts: row.attempts + 1,
      lastError: "webhook host is not public",
      nextAttemptAtMs: Date.now(),
    };
  }
  const signature = signedLaunchSignatureHeader(row.secret, row.body);
  let statusCode: number | null = null;
  let error: string | null = null;
  let ok = false;
  try {
    const response = await fetch(row.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        [SIGNED_LAUNCH_SIGNATURE_HEADER]: signature,
        [SIGNED_LAUNCH_IDEMPOTENCY_HEADER]: row.idempotencyKey,
      },
      body: row.body,
    });
    statusCode = response.status;
    ok = response.ok;
    if (!ok) error = `HTTP ${response.status}`;
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "webhook request failed";
  }
  const attempts = row.attempts + 1;
  if (ok) {
    return {
      ...row,
      status: "delivered",
      attempts,
      lastStatusCode: statusCode,
      lastError: null,
      nextAttemptAtMs: Date.now(),
    };
  }
  const giveUp = attempts >= MAX_ATTEMPTS;
  const delay = BACKOFF_MS[Math.min(attempts, BACKOFF_MS.length - 1)] ?? 3_600_000;
  return {
    ...row,
    status: giveUp ? "failed" : "pending",
    attempts,
    lastStatusCode: statusCode,
    lastError: error,
    nextAttemptAtMs: Date.now() + delay,
  };
}

export async function postSignedLaunchWebhook(input: {
  url: string | null | undefined;
  secret: string;
  event: SignedLaunchWebhookEvent;
  payload: Record<string, unknown>;
  idempotencyKey?: string | null;
  organizationId?: string | null;
}): Promise<WebhookDeliveryStatus> {
  const url = normalizeWebhookUrl(input.url);
  const secret = String(input.secret || "").trim();
  if (!url || !secret) return "skipped";
  const idempotencyKey =
    String(input.idempotencyKey || "").trim() ||
    `${input.event}:${String(input.payload.activity_id || "")}:${String(input.payload.external_user_id || "")}`;
  const existing = await readWebhookEvent(idempotencyKey);
  if (existing?.status === "delivered") return "skipped";
  const body = JSON.stringify({
    event: input.event,
    ...input.payload,
  });
  let row: WebhookEventRow =
    existing || {
      id: crypto.randomUUID(),
      organizationId: input.organizationId || null,
      event: input.event,
      idempotencyKey,
      url,
      secret,
      body,
      status: "pending",
      attempts: 0,
      nextAttemptAtMs: Date.now(),
      lastStatusCode: null,
      lastError: null,
    };
  if (!existing) {
    const inserted = await insertWebhookEvent(row);
    if (inserted === "exists") {
      const again = await readWebhookEvent(idempotencyKey);
      if (again?.status === "delivered") return "skipped";
      if (again) row = again;
    }
  }
  const next = await deliver(row);
  await updateWebhookEvent(next);
  await noteWebhookDelivery(next);
  if (next.status === "delivered") return "delivered";
  if (next.status === "failed") return "failed";
  return "pending";
}

export async function drainOutboundWebhooks(now = Date.now(), limit = 20): Promise<number> {
  const due = await listDueWebhookEvents(now, limit);
  let sent = 0;
  for (const row of due) {
    const next = await deliver(row);
    await updateWebhookEvent(next);
    await noteWebhookDelivery(next);
    sent += 1;
  }
  return sent;
}
