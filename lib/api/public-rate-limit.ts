import type { NextRequest, NextResponse } from "next/server";
import { enforceIpRateLimit } from "@/lib/api/rate-limit";
import { checkRateLimitAsync } from "@/lib/pow-api/rate-limit";
import { jsonError } from "@/lib/api-error-envelope";

/**
 * Abuse ceilings for public browser routes. A person working through a canvas
 * stays far under these. They are not a lock on the public link.
 */
export const PUBLIC_RATE_LIMITS = {
  chatPerIp: 600,
  chatPerToken: 600,
  resultsPerIp: 240,
  resultsPerToken: 240,
  launchPerIp: 120,
  ltiLoginPerIp: 180,
  editorMintPerIp: 60,
} as const;

async function tokenBucket(
  scope: string,
  token: string,
  limitPerMinute: number,
): Promise<NextResponse | null> {
  const id = String(token || "").trim() || "missing";
  const result = await checkRateLimitAsync(`tok:${scope}:${id}`, limitPerMinute);
  if (result.allowed) return null;
  const retryAfterSec = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
  const res = jsonError(429, "Too many requests. Please try again shortly.");
  res.headers.set("Retry-After", String(retryAfterSec));
  res.headers.set("X-RateLimit-Limit", String(result.limit));
  res.headers.set("X-RateLimit-Remaining", "0");
  return res;
}

export async function enforcePublicChatLimit(
  req: NextRequest,
  token: string,
): Promise<NextResponse | null> {
  return (
    (await enforceIpRateLimit(req, "public-chat", PUBLIC_RATE_LIMITS.chatPerIp)) ||
    (await tokenBucket("public-chat", token, PUBLIC_RATE_LIMITS.chatPerToken))
  );
}

export async function enforcePublicResultsLimit(
  req: NextRequest,
  token: string,
): Promise<NextResponse | null> {
  return (
    (await enforceIpRateLimit(req, "public-results", PUBLIC_RATE_LIMITS.resultsPerIp)) ||
    (await tokenBucket("public-results", token, PUBLIC_RATE_LIMITS.resultsPerToken))
  );
}

export async function enforceLaunchConsumeLimit(req: NextRequest): Promise<NextResponse | null> {
  return enforceIpRateLimit(req, "launch-consume", PUBLIC_RATE_LIMITS.launchPerIp);
}

export async function enforceLtiLoginLimit(req: NextRequest): Promise<NextResponse | null> {
  return enforceIpRateLimit(req, "lti-login", PUBLIC_RATE_LIMITS.ltiLoginPerIp);
}
