import type { VerificationFlow } from "@/lib/protocols/verification-flow";

export type LtiCatalogProtocol = {
  type: "protocol";
  id: string;
  name: string;
  challenge: string;
  publicToken: string;
};

/**
 * Protocols the deep-link picker may offer: owned by an org member AND belonging to the
 * launching platform's organization. A member's personal or other-org protocols are left out.
 */
export function catalogProtocolsForOrganization(
  flows: readonly VerificationFlow[],
  organizationId: string,
): LtiCatalogProtocol[] {
  const org = String(organizationId || "").trim();
  if (!org) return [];
  const items: LtiCatalogProtocol[] = [];
  for (const flow of flows) {
    if (!flow.publicToken) continue;
    if (String(flow.organizationId || "").trim() !== org) continue;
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
