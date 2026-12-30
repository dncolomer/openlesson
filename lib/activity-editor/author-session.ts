import type { LtiLaunchSession } from "@/lib/lti/session";

/** Authors (signed) and LMS instructors may open the hosted editor. Reviewers may not. */
export function sessionCanAuthorActivities(session: LtiLaunchSession | null | undefined): boolean {
  if (!session?.organizationId) return false;
  const signedRole = session.signedLaunch?.role;
  if (signedRole) return signedRole === "author";
  return session.instructor === true;
}
