import { notFound } from "next/navigation";
import { ActivityCanvasWorkPage } from "@/components/activity-editor/canvas-work-page";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export const runtime = "nodejs";

export default async function ActivityReferencePage({
  params,
}: {
  params: Promise<{ draft: string }>;
}) {
  const { draft: token } = await params;
  const record = await getActivityEditorDraftByRaw(token);
  if (!record) notFound();
  const audience = audienceFromSession(await readLtiLaunchSession());
  return (
    <LtiThemeShell theme={record.payload.theme} audience={audience}>
      <ActivityCanvasWorkPage draftToken={token} kind="reference" initialDraft={record.payload} />
    </LtiThemeShell>
  );
}
