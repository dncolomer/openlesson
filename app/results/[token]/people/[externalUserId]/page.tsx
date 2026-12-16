import { AudienceProvider } from "@/components/audience/audience-provider";
import {
  LtiActivityResultsForbidden,
  LtiActivityResultsMissing,
  LtiActivityResultsView,
} from "@/components/lti/lti-activity-results";
import { audienceFromSession } from "@/lib/audience/session";
import { loadLtiActivityResults } from "@/lib/lti/activity-results-load";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export default async function PersonResultsPage({
  params,
}: {
  params: Promise<{ token: string; externalUserId: string }>;
}) {
  const { token, externalUserId } = await params;
  const session = await readLtiLaunchSession();
  const audience = audienceFromSession(session);
  const loaded = await loadLtiActivityResults({ session, token });
  if (!loaded.ok && loaded.status === 403) {
    return (
      <AudienceProvider audience={audience}>
        <LtiActivityResultsForbidden />
      </AudienceProvider>
    );
  }
  if (!loaded.ok) return <LtiActivityResultsMissing message={loaded.message} />;
  return (
    <AudienceProvider audience={audience}>
      <LtiActivityResultsView
        model={loaded.model}
        initialExternalUserId={decodeURIComponent(externalUserId)}
      />
    </AudienceProvider>
  );
}
