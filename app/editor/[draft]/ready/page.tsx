import { notFound } from "next/navigation";
import { ActivityCreatedSummary } from "@/components/activity-editor/activity-created-summary";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";
import { getAppOrigin } from "@/lib/app-url";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export const runtime = "nodejs";

export default async function ActivityReadyPage({
  params,
}: {
  params: Promise<{ draft: string }>;
}) {
  const { draft: token } = await params;
  const record = await getActivityEditorDraftByRaw(token);
  const published = record?.payload.published;
  if (!record || !published) notFound();
  const audience = audienceFromSession(await readLtiLaunchSession());
  return (
    <LtiThemeShell theme={record.payload.theme} audience={audience}>
      <ActivityCreatedSummary
        summary={published}
        origin={getAppOrigin()}
        audience={audience}
      />
    </LtiThemeShell>
  );
}
