import {
  ltiLaunchOpensClassOverview,
  type HostedResultsDoor,
  type LtiLaunchSession,
} from "@/lib/lti/session";
import { isSignedLaunchSession } from "@/lib/signed-launch/session";

export function hostedResultsDoorFromSession(
  session: LtiLaunchSession | null,
): HostedResultsDoor {
  return session?.signedLaunch?.role === "reviewer" ? "signed" : "lti";
}

export function authorizeHostedResults(
  session: LtiLaunchSession | null,
  door: HostedResultsDoor,
): { ok: false; status: 401 | 403; message: string } | null {
  if (!session) return { ok: false, status: 401, message: "No launch session" };
  if (door === "signed") {
    if (session.signedLaunch?.role !== "reviewer") {
      return { ok: false, status: 403, message: "Reviewer launch required" };
    }
    return null;
  }
  if (isSignedLaunchSession(session)) {
    return { ok: false, status: 403, message: "Instructor launch required" };
  }
  if (!session.instructor && !ltiLaunchOpensClassOverview(session)) {
    return { ok: false, status: 403, message: "Instructor launch required" };
  }
  return null;
}
