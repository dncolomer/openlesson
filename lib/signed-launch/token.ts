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
  consumeSignedLaunchJti,
  isSignedLaunchConsumed,
} from "@/lib/signed-launch/consume-store";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseSignedLaunchRole(value: unknown): SignedLaunchRole | null {
  const role = text(value).toLowerCase();
  if (role === "user") return "candidate";
  return SIGNED_LAUNCH_ROLES.includes(role as SignedLaunchRole)
    ? (role as SignedLaunchRole)
    : null;
}

export function signedLaunchTtlMs(expiresInSeconds: unknown): number {
  if (expiresInSeconds == null || expiresInSeconds === "") return SIGNED_LAUNCH_DEFAULT_TTL_MS;
  const n = typeof expiresInSeconds === "number" ? expiresInSeconds : Number(expiresInSeconds);
  if (!Number.isFinite(n) || n <= 0) return SIGNED_LAUNCH_DEFAULT_TTL_MS;
  const ms = n <= 86_400 ? n * 1000 : n;
  return Math.min(SIGNED_LAUNCH_MAX_TTL_MS, Math.max(SIGNED_LAUNCH_MIN_TTL_MS, Math.floor(ms)));
}

export function webhookSecretForJti(jti: string): string {
  const id = text(jti);
  const digest = createHmac("sha256", Buffer.from(ltiMacSecret()))
    .update(`signed-launch-webhook:${id}`)
    .digest("base64url");
  return `whsec_${digest}`;
}

export async function signSignedLaunchToken(input: {
  organizationId: string;
  role: SignedLaunchRole;
  externalUserId: string;
  displayName: string;
  externalContextId: string;
  activityId?: string | null;
  returnUrl?: string | null;
  webhookUrl?: string | null;
  now?: number;
  ttlMs?: number;
  jti?: string;
}): Promise<{ token: string; claims: SignedLaunchClaims; webhookSecret: string }> {
  const now = input.now ?? Date.now();
  const ttlMs = input.ttlMs ?? SIGNED_LAUNCH_DEFAULT_TTL_MS;
  const jti = text(input.jti) || crypto.randomUUID();
  const claims: SignedLaunchClaims = {
    purpose: SIGNED_LAUNCH_PURPOSE,
    jti,
    organizationId: text(input.organizationId),
    role: input.role,
    externalUserId: text(input.externalUserId),
    displayName: text(input.displayName),
    externalContextId: text(input.externalContextId),
    activityId: text(input.activityId) || null,
    returnUrl: text(input.returnUrl) || null,
    webhookUrl: text(input.webhookUrl) || null,
    exp: Math.floor((now + ttlMs) / 1000),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(claims));
  const token = await new CompactSign(bytes)
    .setProtectedHeader({ alg: "HS256" })
    .sign(ltiMacSecret());
  return { token, claims, webhookSecret: webhookSecretForJti(jti) };
}

export async function verifySignedLaunchToken(
  token: string,
  now = Date.now(),
): Promise<SignedLaunchClaims | null> {
  const value = text(token);
  if (!value) return null;
  try {
    const { payload } = await compactVerify(value, ltiMacSecret());
    const parsed = JSON.parse(new TextDecoder().decode(payload)) as SignedLaunchClaims;
    if (!parsed || parsed.purpose !== SIGNED_LAUNCH_PURPOSE) return null;
    if (!text(parsed.jti) || !text(parsed.organizationId)) return null;
    if (!parseSignedLaunchRole(parsed.role)) return null;
    if (!text(parsed.externalUserId) || !text(parsed.externalContextId)) return null;
    if (!Number.isFinite(parsed.exp) || parsed.exp * 1000 <= now) return null;
    return {
      ...parsed,
      activityId: text(parsed.activityId) || null,
      returnUrl: text(parsed.returnUrl) || null,
      webhookUrl: text(parsed.webhookUrl) || null,
      displayName: text(parsed.displayName),
    };
  } catch {
    return null;
  }
}

export async function consumeSignedLaunchToken(
  token: string,
  now = Date.now(),
): Promise<SignedLaunchClaims | null> {
  const claims = await verifySignedLaunchToken(token, now);
  if (!claims) return null;
  if (isSignedLaunchConsumed(claims.jti, now)) return null;
  if (!consumeSignedLaunchJti(claims.jti, claims.exp * 1000)) return null;
  return claims;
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
