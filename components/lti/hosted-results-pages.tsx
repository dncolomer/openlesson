import { AudienceProvider } from "@/components/audience/audience-provider";
import {
  LtiActivityPersonResultsView,
  LtiActivityResultsForbidden,
  LtiActivityResultsMissing,
  LtiActivityResultsView,
} from "@/components/lti/lti-activity-results";
import { audienceFromSession } from "@/lib/audience/session";
import {
  loadLtiActivityPersonResults,
  loadLtiActivityResults,
} from "@/lib/lti/activity-results-load";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import type { HostedResultsDoor } from "@/lib/lti/session";

export async function HostedGroupResultsPage({
  token,
  door,
}: {
  token: string;
  door: HostedResultsDoor;
}) {
  const session = await readLtiLaunchSession();
  const audience = audienceFromSession(session);
  const loaded = await loadLtiActivityResults({ session, token, door });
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
      <LtiActivityResultsView model={loaded.model} />
    </AudienceProvider>
  );
}

export async function HostedPersonResultsPage({
  token,
  externalUserId,
  door,
}: {
  token: string;
  externalUserId: string;
  door: HostedResultsDoor;
}) {
  const session = await readLtiLaunchSession();
  const audience = audienceFromSession(session);
  const loaded = await loadLtiActivityPersonResults({
    session,
    token,
    externalUserId,
    door,
  });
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
      <LtiActivityPersonResultsView model={loaded.model} />
    </AudienceProvider>
  );
}
