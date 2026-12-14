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

/**
 * Instructor session for LTI APIs.
 * A deep-link editor handoff token always wins over the launch cookie: the new
 * tab is first-party and may carry a different (or empty) `us_lti_launch` cookie
 * than the Moodle iframe that minted the token.
 */
export async function readLtiInstructorSession(
  req?: NextRequest,
): Promise<LtiLaunchSession | null> {
  if (req) {
    const token = handoffTokenFromRequest(req);
    if (token) {
      const parsed = await verifyDeepLinkHandoffToken(token);
      return parsed?.session.instructor ? parsed.session : null;
    }
  }
  const fromCookie = await readLtiLaunchSession();
  return fromCookie?.instructor ? fromCookie : null;
}
