import { CompactSign, compactVerify } from "jose";
import { LTI_LAUNCH_COOKIE, type LtiLaunchSession } from "@/lib/lti/session";

const COOKIE_MAX_AGE = 60 * 60 * 12;

let warnedOrgKeyFallback = false;

/**
 * Launch cookies and signed-launch tokens. Never uses the database admin key.
 * Prefer LTI_COOKIE_SECRET. ORG_SECRETS_ENCRYPTION_KEY is a production fallback
 * so a missing dedicated secret does not take launches offline.
 */
export function ltiMacSecret(): Uint8Array {
  const dedicated = String(process.env.LTI_COOKIE_SECRET || "").trim();
  if (dedicated) return new TextEncoder().encode(dedicated);
  const orgKey = String(process.env.ORG_SECRETS_ENCRYPTION_KEY || "").trim();
  if (orgKey) {
    if (!warnedOrgKeyFallback) {
      warnedOrgKeyFallback = true;
      console.warn(
        "[lti-cookie] LTI_COOKIE_SECRET is not set; using ORG_SECRETS_ENCRYPTION_KEY. Set a dedicated LTI_COOKIE_SECRET.",
      );
    }
    return new TextEncoder().encode(orgKey);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "LTI_COOKIE_SECRET must be set in production (refusing to use the service role key).",
    );
  }
  return new TextEncoder().encode("lti-dev-cookie-secret");
}

export async function encodeLaunchCookie(session: LtiLaunchSession): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(session));
  return new CompactSign(bytes).setProtectedHeader({ alg: "HS256" }).sign(ltiMacSecret());
}

export async function decodeLaunchCookie(token: string): Promise<LtiLaunchSession | null> {
  const value = String(token || "").trim();
  if (!value) return null;
  try {
    const { payload } = await compactVerify(value, ltiMacSecret());
    const session = JSON.parse(new TextDecoder().decode(payload)) as LtiLaunchSession;
    if (!session || typeof session !== "object") return null;
    if (!String(session.identity || "").trim()) return null;
    return session;
  } catch {
    return null;
  }
}

export function launchCookieOptions() {
  return {
    name: LTI_LAUNCH_COOKIE,
    httpOnly: true,
    sameSite: "none" as const,
    secure: true,
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}
