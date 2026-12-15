import { notFound } from "next/navigation";
import { VerificationInterfaceFrame } from "@/components/verification-interface-frame";
import { getInterfaceTokenByRaw } from "@/lib/interface-tokens";
import { getProtocolSetting } from "@/lib/organization/protocol-settings-store";
import { protocolSettingLocked } from "@/lib/organization/protocol-settings";
import { loadOrganizationBranding } from "@/lib/organization/account-branding";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function SettingsPreviewPage({ params }: PageProps) {
  const { token } = await params;
  const record = await getInterfaceTokenByRaw(token);
  if (!record || record.kind !== "settings_preview" || !record.protocolSettingId) {
    notFound();
  }
  const setting = await getProtocolSetting(
    createAdminClient(),
    record.organizationId,
    record.protocolSettingId,
  );
  if (!setting?.id) notFound();
  const branding = await loadOrganizationBranding(
    createAdminClient(),
    record.organizationId,
  );
  return (
    <VerificationInterfaceFrame
      mode="preview"
      title="Protocol"
      style={setting.style}
      viewOnly={protocolSettingLocked(setting)}
      logoUrl={branding?.logoUrl ?? null}
    />
  );
}
