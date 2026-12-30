import { CompactSign, compactVerify } from "jose";
import { createHmac, timingSafeEqual } from "node:crypto";
import { ltiMacSecret } from "@/lib/lti/cookie";
import {
  SIGNED_LAUNCH_DEFAULT_TTL_MS,
  SIGNED_LAUNCH_MAX_TTL_MS,
  SIGNED_LAUNCH_MIN_TTL_MS,
  SIGNED_LAUNCH_PURPOSE,
  SIGNED_LAUNCH_ROLES,
  type SignedLaunchClaims,
  type SignedLaunchRole,
} from "@/lib/signed-launch/types";
import {
  consumeSignedLaunchRecord,
  randomWebhookSecret,
  saveSignedLaunchRecord,
} from "@/lib/signed-launch/durable-store";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseSignedLaunchRole(value: unknown): SignedLaunchRole | null {
  const role = text(value).toLowerCase();
  if (role === "candidate" || role === "user") return "user";
  return SIGNED_LAUNCH_ROLES.includes(role as SignedLaunchRole)
    ? (role as SignedLaunchRole)
    : null;
}

export function isSignedUserRole(role: unknown): boolean {
  const value = text(role).toLowerCase();
  return value === "user" || value === "candidate";
}

export function signedLaunchExpiresInError(expiresInSeconds: unknown): string | null {
  if (expiresInSeconds == null || expiresInSeconds === "") return null;
  const n = typeof expiresInSeconds === "number" ? expiresInSeconds : Number(expiresInSeconds);
  if (!Number.isFinite(n) || n <= 0) return "expires_in must be at least 60 seconds";
  const seconds = n <= 86_400 ? n : n / 1000;
  if (seconds < SIGNED_LAUNCH_MIN_TTL_MS / 1000) return "expires_in must be at least 60 seconds";
  return null;
}

export function signedLaunchTtlMs(expiresInSeconds: unknown): number {
  if (expiresInSeconds == null || expiresInSeconds === "") return SIGNED_LAUNCH_DEFAULT_TTL_MS;
  const n = typeof expiresInSeconds === "number" ? expiresInSeconds : Number(expiresInSeconds);
  if (!Number.isFinite(n) || n <= 0) return SIGNED_LAUNCH_DEFAULT_TTL_MS;
  const ms = n <= 86_400 ? n * 1000 : n;
  return Math.min(SIGNED_LAUNCH_MAX_TTL_MS, Math.max(SIGNED_LAUNCH_MIN_TTL_MS, Math.floor(ms)));
}

/** @deprecated Webhook secrets are random values stored with the launch. */
export function webhookSecretForJti(jti: string): string {
  const id = text(jti);
  const digest = createHmac("sha256", Buffer.from(ltiMacSecret()))
    .update(`signed-launch-webhook:${id}`)
    .digest("base64url");
  return `whsec_${digest}`;
}

export async function signSignedLaunchToken(input: {
  organizationId: string;
  role: SignedLaunchRole | "candidate";
  externalUserId: string;
  displayName: string;
  externalContextId: string;
  activityId?: string | null;
  returnUrl?: string | null;
  returnLabel?: string | null;
  webhookUrl?: string | null;
  now?: number;
  ttlMs?: number;
  jti?: string;
}): Promise<{ token: string; claims: SignedLaunchClaims; webhookSecret: string }> {
  const now = input.now ?? Date.now();
  const ttlMs = input.ttlMs ?? SIGNED_LAUNCH_DEFAULT_TTL_MS;
  const jti = text(input.jti) || crypto.randomUUID();
  const role = parseSignedLaunchRole(input.role);
  if (!role) throw new Error("role must be author, user, or reviewer");
  const claims: SignedLaunchClaims = {
    purpose: SIGNED_LAUNCH_PURPOSE,
    jti,
    organizationId: text(input.organizationId),
    role,
    externalUserId: text(input.externalUserId),
    displayName: text(input.displayName),
    externalContextId: text(input.externalContextId),
    activityId: text(input.activityId) || null,
    returnUrl: text(input.returnUrl) || null,
    returnLabel: text(input.returnLabel) || null,
    webhookUrl: text(input.webhookUrl) || null,
    exp: Math.floor((now + ttlMs) / 1000),
  };
  const webhookSecret = randomWebhookSecret();
  await saveSignedLaunchRecord({
    jti,
    organizationId: claims.organizationId,
    role: claims.role,
    externalUserId: claims.externalUserId,
    externalContextId: claims.externalContextId,
    activityId: claims.activityId,
    returnUrl: claims.returnUrl,
    webhookUrl: claims.webhookUrl,
    webhookSecret,
    expiresAtMs: claims.exp * 1000,
    consumedAtMs: null,
  });
  const bytes = new TextEncoder().encode(JSON.stringify(claims));
  const token = await new CompactSign(bytes)
    .setProtectedHeader({ alg: "HS256" })
    .sign(ltiMacSecret());
  return { token, claims, webhookSecret };
}

async function readSignedLaunchClaims(token: string): Promise<SignedLaunchClaims | null> {
  const value = text(token);
  if (!value) return null;
  try {
    const { payload } = await compactVerify(value, ltiMacSecret());
    const parsed = JSON.parse(new TextDecoder().decode(payload)) as SignedLaunchClaims;
    if (!parsed || parsed.purpose !== SIGNED_LAUNCH_PURPOSE) return null;
    if (!text(parsed.jti) || !text(parsed.organizationId)) return null;
    const role = parseSignedLaunchRole(parsed.role);
    if (!role) return null;
    if (!text(parsed.externalUserId) || !text(parsed.externalContextId)) return null;
    return {
      ...parsed,
      role,
      activityId: text(parsed.activityId) || null,
      returnUrl: text(parsed.returnUrl) || null,
      returnLabel: text(parsed.returnLabel) || null,
      webhookUrl: text(parsed.webhookUrl) || null,
      displayName: text(parsed.displayName),
    };
  } catch {
    return null;
  }
}

export async function verifySignedLaunchToken(
  token: string,
  now = Date.now(),
): Promise<SignedLaunchClaims | null> {
  const claims = await readSignedLaunchClaims(token);
  if (!claims || !Number.isFinite(claims.exp) || claims.exp * 1000 <= now) return null;
  return claims;
}

export type SignedLaunchConsumeFailure = "invalid" | "expired" | "replay";

export async function classifySignedLaunchConsume(
  token: string,
  now = Date.now(),
): Promise<{ ok: true; claims: SignedLaunchClaims } | { ok: false; reason: SignedLaunchConsumeFailure }> {
  const claims = await readSignedLaunchClaims(token);
  if (!claims) return { ok: false, reason: "invalid" };
  if (!Number.isFinite(claims.exp) || claims.exp * 1000 <= now) {
    return { ok: false, reason: "expired" };
  }
  const outcome = await consumeSignedLaunchRecord(claims.jti, now);
  if (outcome === "ok") return { ok: true, claims };
  if (outcome === "expired") return { ok: false, reason: "expired" };
  return { ok: false, reason: "replay" };
}

export async function consumeSignedLaunchToken(
  token: string,
  now = Date.now(),
): Promise<SignedLaunchClaims | null> {
  const classified = await classifySignedLaunchConsume(token, now);
  return classified.ok ? classified.claims : null;
}

export function signedLaunchSignatureHeader(secret: string, body: string, timestampMs = Date.now()): string {
  const t = Math.floor(timestampMs / 1000);
  const v1 = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

export function verifySignedLaunchSignature(input: {
  secret: string;
  body: string;
  header: string;
  nowMs?: number;
  toleranceSec?: number;
}): boolean {
  const header = text(input.header);
  const parts = Object.fromEntries(
    header
      .split(",")
      .map((part) => part.split("="))
      .filter((pair) => pair.length === 2)
      .map(([key, value]) => [String(key).trim(), String(value).trim()]),
  );
  const t = Number(parts.t);
  const v1 = parts.v1 || "";
  if (!Number.isFinite(t) || !v1) return false;
  const now = Math.floor((input.nowMs ?? Date.now()) / 1000);
  const tolerance = input.toleranceSec ?? 300;
  if (Math.abs(now - t) > tolerance) return false;
  const expected = createHmac("sha256", input.secret).update(`${t}.${input.body}`).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(v1, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
