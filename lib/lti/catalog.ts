import type { VerificationFlow } from "@/lib/protocols/verification-flow";

export type LtiCatalogProtocol = {
  type: "protocol";
  id: string;
  name: string;
  challenge: string;
  publicToken: string;
};

export type LtiCatalogRegion = {
  type: "region";
  id: string;
  name: string;
};

function launchOrgId(organizationId: string | null | undefined): string {
  return String(organizationId || "").trim();
}

/** True when stored content belongs to the LMS launch organization's id. */
export function contentInLaunchOrganization(
  contentOrganizationId: string | null | undefined,
  launchOrganizationId: string | null | undefined,
): boolean {
  const launch = launchOrgId(launchOrganizationId);
  const content = String(contentOrganizationId || "").trim();
  return Boolean(launch) && content === launch;
}

/**
 * Protocols the deep-link picker may offer: owned by an org member AND belonging to the
 * launching platform's organization. A member's personal or other-org protocols are left out.
 */
export function catalogProtocolsForOrganization(
  flows: readonly VerificationFlow[],
  organizationId: string,
): LtiCatalogProtocol[] {
  const org = launchOrgId(organizationId);
  if (!org) return [];
  const items: LtiCatalogProtocol[] = [];
  for (const flow of flows) {
    if (!flow.publicToken) continue;
    if (!contentInLaunchOrganization(flow.organizationId, org)) continue;
    items.push({
      type: "protocol",
      id: flow.id,
      name: flow.name,
      challenge: flow.topic,
      publicToken: flow.publicToken,
    });
  }
  return items;
}

/**
 * Knowledge regions the deep-link picker may offer: rows whose organization_id
 * is the launching platform's organization. Same-owner rows from other orgs are left out.
 */
export function catalogRegionsForOrganization(
  rows: readonly { id?: unknown; name?: unknown; organization_id?: unknown }[],
  organizationId: string,
): LtiCatalogRegion[] {
  const org = launchOrgId(organizationId);
  if (!org) return [];
  const items: LtiCatalogRegion[] = [];
  for (const row of rows) {
    if (!contentInLaunchOrganization(String(row.organization_id ?? ""), org)) continue;
    const id = String(row.id || "").trim();
    if (!id) continue;
    items.push({
      type: "region",
      id,
      name: String(row.name || "Knowledge region"),
    });
  }
  return items;
}
