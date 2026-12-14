import { LtiDeepLinkForbidden } from "@/components/lti/lti-deep-link-picker";
import { LtiDeepLinkIntro } from "@/components/lti/lti-deep-link-intro";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export default async function LtiDeepLinkPage() {
  const session = await readLtiLaunchSession();
  if (!session?.instructor) return <LtiDeepLinkForbidden />;
  return <LtiDeepLinkIntro />;
}
