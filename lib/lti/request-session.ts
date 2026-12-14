import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { decodeLaunchCookie } from "@/lib/lti/cookie";
import { handoffTokenFromRequest, verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";
import { LTI_LAUNCH_COOKIE, type LtiLaunchSession } from "@/lib/lti/session";

export async function readLtiLaunchSession(): Promise<LtiLaunchSession | null> {
  const jar = await cookies();
  return decodeLaunchCookie(jar.get(LTI_LAUNCH_COOKIE)?.value || "");
}

export function isInstructorLaunch(session: LtiLaunchSession | null): boolean {
  return Boolean(session?.instructor);
}

/** Cookie launch, or a short-lived deep-link editor handoff token (new tab). */
export async function readLtiInstructorSession(
  req?: NextRequest,
): Promise<LtiLaunchSession | null> {
  const fromCookie = await readLtiLaunchSession();
  if (fromCookie?.instructor) return fromCookie;
  if (!req) return null;
  const parsed = await verifyDeepLinkHandoffToken(handoffTokenFromRequest(req));
  return parsed?.session.instructor ? parsed.session : null;
}
