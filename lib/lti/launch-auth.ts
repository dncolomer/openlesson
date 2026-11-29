import { jsonError } from "@/lib/api-error-envelope";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { organizationAdminUserId } from "@/lib/lti/store";
import type { LtiLaunchSession } from "@/lib/lti/session";
import { NextResponse } from "next/server";

export async function requireLtiSession(): Promise<
  { error: NextResponse } | { session: LtiLaunchSession }
> {
  const session = await readLtiLaunchSession();
  if (!session) return { error: jsonError(401, "No LTI launch") as NextResponse };
  return { session };
}

export async function requireLtiOrgOwner(opts?: { instructor?: boolean }): Promise<
  | { error: NextResponse }
  | { session: LtiLaunchSession; ownerUserId: string; organizationId: string }
> {
  const session = await readLtiLaunchSession();
  if (!session) return { error: jsonError(401, "No LTI launch") as NextResponse };
  if (opts?.instructor && !session.instructor) {
    return { error: jsonError(403, "Instructor launch required") as NextResponse };
  }
  const ownerUserId = await organizationAdminUserId(session.organizationId);
  if (!ownerUserId) {
    return { error: jsonError(400, "Organization has no owner") as NextResponse };
  }
  return { session, ownerUserId, organizationId: session.organizationId };
}
