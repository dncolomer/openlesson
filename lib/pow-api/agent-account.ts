import { createAdminClient } from "@/lib/supabase/admin";
import {
  accountWriteWantsClearLogo,
  loadOrganizationBranding,
  presentOrganizationBrandingJson,
} from "@/lib/organization/account-branding";
import { ProtocolSettingsError } from "@/lib/organization/protocol-settings";
import {
  clearOrganizationLogo,
  parseLogoPayload,
  uploadOrganizationLogo,
} from "@/lib/organization/upload-logo";

export async function getAgentAccount(organizationId: string) {
  const branding = await loadOrganizationBranding(createAdminClient(), organizationId);
  if (!branding) throw new ProtocolSettingsError(404, "Organization not found");
  return { organization: presentOrganizationBrandingJson(branding) };
}

export async function updateAgentAccount(
  organizationId: string,
  body: Record<string, unknown>,
) {
  const admin = createAdminClient();
  const logo = parseLogoPayload(body);
  if (logo) {
    const uploaded = await uploadOrganizationLogo(admin, organizationId, logo);
    if (!uploaded.ok) {
      throw new ProtocolSettingsError(uploaded.status, uploaded.error);
    }
  } else if (accountWriteWantsClearLogo(body)) {
    const cleared = await clearOrganizationLogo(admin, organizationId);
    if (!cleared.ok) {
      throw new ProtocolSettingsError(cleared.status, cleared.error);
    }
  }
  const branding = await loadOrganizationBranding(admin, organizationId);
  if (!branding) throw new ProtocolSettingsError(404, "Organization not found");
  return { organization: presentOrganizationBrandingJson(branding) };
}
