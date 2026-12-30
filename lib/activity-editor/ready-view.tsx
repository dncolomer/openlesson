import { notFound } from "next/navigation";
import { ActivityCreatedSummary } from "@/components/activity-editor/activity-created-summary";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";
import { getAppOrigin } from "@/lib/app-url";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import {
  launchReturnFromSession,
  launchReturnWithActivity,
} from "@/lib/signed-launch/partner-return";

function draftTokenFromParam(raw: string): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function ActivityReadyView({ draft }: { draft: string }) {
  const token = draftTokenFromParam(draft);
  const record = await getActivityEditorDraftByRaw(token);
  const published = record?.payload.published;
  if (!record || !published) notFound();
  const session = await readLtiLaunchSession();
  const audience = audienceFromSession(session);
  const partnerReturn = launchReturnWithActivity({
    target: launchReturnFromSession(session),
    activityId: published.activityId,
    version: record.payload.publishedVersion ?? record.payload.embeddingsVersion,
  });
  return (
    <LtiThemeShell
      theme={record.payload.theme}
      audience={audience}
      returnUrl={partnerReturn?.url}
      returnLabel={partnerReturn?.label}
    >
      <ActivityCreatedSummary
        summary={published}
        origin={getAppOrigin()}
        audience={audience}
        draftToken={token}
      />
    </LtiThemeShell>
  );
}
