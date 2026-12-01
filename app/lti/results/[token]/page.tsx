import {
  LtiActivityResultsForbidden,
  LtiActivityResultsMissing,
  LtiActivityResultsView,
} from "@/components/lti/lti-activity-results";
import { loadLtiActivityResults } from "@/lib/lti/activity-results-load";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export default async function LtiActivityResultsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const session = await readLtiLaunchSession();
  const loaded = await loadLtiActivityResults({ session, token });
  if (!loaded.ok && loaded.status === 403) return <LtiActivityResultsForbidden />;
  if (!loaded.ok) return <LtiActivityResultsMissing message={loaded.message} />;
  return <LtiActivityResultsView model={loaded.model} />;
}
