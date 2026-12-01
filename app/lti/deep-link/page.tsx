import { LtiDeepLinkForbidden, LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export default async function LtiDeepLinkPage() {
  const session = await readLtiLaunchSession();
  if (!session?.instructor) return <LtiDeepLinkForbidden />;
  return <LtiDeepLinkPicker />;
}
