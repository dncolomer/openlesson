import { LtiDeepLinkForbidden, LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";

export default async function LtiDeepLinkEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ handoff?: string }>;
}) {
  const token = String((await searchParams).handoff || "").trim();
  const parsed = await verifyDeepLinkHandoffToken(token);
  if (!parsed?.session.instructor) return <LtiDeepLinkForbidden />;
  return (
    <LtiThemeShell theme={parsed.session.theme}>
      <LtiDeepLinkPicker handoffToken={token} handoffId={parsed.handoffId} />
    </LtiThemeShell>
  );
}
