import { notFound } from "next/navigation";
import { ActivityCanvasWorkPage } from "@/components/activity-editor/canvas-work-page";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";

export const runtime = "nodejs";

export default async function ActivityReferencePage({
  params,
}: {
  params: Promise<{ draft: string }>;
}) {
  const { draft: token } = await params;
  const record = await getActivityEditorDraftByRaw(token);
  if (!record) notFound();
  return (
    <LtiThemeShell theme={record.payload.theme}>
      <ActivityCanvasWorkPage draftToken={token} kind="reference" initialDraft={record.payload} />
    </LtiThemeShell>
  );
}
