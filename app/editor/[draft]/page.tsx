import { notFound } from "next/navigation";
import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { launchReturnFromSession } from "@/lib/signed-launch/partner-return";

export const runtime = "nodejs";

export default async function ActivityEditorPage({
  params,
}: {
  params: Promise<{ draft: string }>;
}) {
  const { draft: token } = await params;
  const record = await getActivityEditorDraftByRaw(token);
  if (!record) notFound();
  const session = await readLtiLaunchSession();
  const audience = audienceFromSession(session);
  const partnerReturn = launchReturnFromSession(session);
  return (
    <LtiThemeShell
      theme={record.payload.theme}
      audience={audience}
      returnUrl={partnerReturn?.url}
      returnLabel={partnerReturn?.label}
    >
      <ActivityEditor
        draftToken={token}
        initialDraft={record.payload}
        handoffToken={record.payload.handoffToken}
        handoffId={record.payload.handoffId}
      />
    </LtiThemeShell>
  );
}
