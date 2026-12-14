import { isSignedLaunchSession } from "@/lib/signed-launch/session";
import type { LtiLaunchSession } from "@/lib/lti/session";
import type { ProductAudience } from "@/lib/audience/terminology";

export function audienceFromSession(
  session: LtiLaunchSession | null | undefined,
): ProductAudience {
  return isSignedLaunchSession(session) ? "signed" : "lti";
}
