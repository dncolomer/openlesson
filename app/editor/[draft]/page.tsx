import { notFound } from "next/navigation";
import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";

export const runtime = "nodejs";

export default async function ActivityEditorPage({
  params,
}: {
  params: Promise<{ draft: string }>;
}) {
  const { draft: token } = await params;
  const record = await getActivityEditorDraftByRaw(token);
  if (!record) notFound();
  return (
    <LtiThemeShell theme={record.payload.theme}>
      <ActivityEditor
        draftToken={token}
        initialDraft={record.payload}
        handoffToken={record.payload.handoffToken}
        handoffId={record.payload.handoffId}
      />
    </LtiThemeShell>
  );
}
