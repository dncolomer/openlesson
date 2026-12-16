import { notFound } from "next/navigation";
import { VerificationInterfaceFrame } from "@/components/verification-interface-frame";
import { getInterfaceTokenByRaw } from "@/lib/interface-tokens";
import { resolveSidebarStyleForProtocol } from "@/lib/organization/protocol-settings-store";
import { getVerificationFlowById } from "@/lib/protocols/verification-flow-repository";
import { loadOrganizationBranding } from "@/lib/organization/account-branding";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function PrepareBoardPage({ params }: PageProps) {
  const { token } = await params;
  const record = await getInterfaceTokenByRaw(token);
  if (!record || record.kind !== "prepare_board" || !record.protocolId) notFound();
  const protocol = await getVerificationFlowById(record.protocolId);
  if (!protocol || (protocol.organizationId && protocol.organizationId !== record.organizationId)) {
    notFound();
  }
  const admin = createAdminClient();
  const style = await resolveSidebarStyleForProtocol(
    admin,
    record.organizationId,
    protocol.protocolSettingId,
  );
  const branding = await loadOrganizationBranding(admin, record.organizationId);
  return (
    <VerificationInterfaceFrame
      mode="prepare"
      title={protocol.name || "Protocol"}
      style={style}
      scene={protocol.openingCanvasScene}
      saveUrl={`/api/prepare/${encodeURIComponent(token)}`}
      logoUrl={branding?.logoUrl ?? null}
    />
  );
}
