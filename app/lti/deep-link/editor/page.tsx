import { redirect } from "next/navigation";
import { LtiDeepLinkForbidden } from "@/components/lti/lti-deep-link-picker";
import { activityEditorPath } from "@/lib/activity-editor/paths";
import { createActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import { verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";

export default async function LtiDeepLinkEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ handoff?: string }>;
}) {
  const token = String((await searchParams).handoff || "").trim();
  const parsed = await verifyDeepLinkHandoffToken(token);
  if (!parsed?.session.instructor) return <LtiDeepLinkForbidden />;
  const minted = await createActivityEditorDraft({
    organizationId: parsed.session.organizationId,
    payload: {
      handoffToken: token,
      handoffId: parsed.handoffId,
      organizationId: parsed.session.organizationId,
      theme: parsed.session.theme ?? null,
    },
  });
  redirect(activityEditorPath(minted.token));
}
