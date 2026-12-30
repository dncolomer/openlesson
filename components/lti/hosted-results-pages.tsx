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
  version,
}: {
  token: string;
  door: HostedResultsDoor;
  version?: string | null;
}) {
  const session = await readLtiLaunchSession();
  const audience = audienceFromSession(session);
  const loaded = await loadLtiActivityResults({ session, token, door, version });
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
  version,
}: {
  token: string;
  externalUserId: string;
  door: HostedResultsDoor;
  version?: string | null;
}) {
  const session = await readLtiLaunchSession();
  const audience = audienceFromSession(session);
  const loaded = await loadLtiActivityPersonResults({
    session,
    token,
    externalUserId,
    door,
    version,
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
