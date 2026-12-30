import type { FlowcfgCatalogProblem, FlowcfgReadyCatalogProblem } from "@/lib/flowcfg-embeddings-api";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";

export type LtiCatalogProtocol = {
  type: "protocol";
  id: string;
  name: string;
  challenge: string;
  publicToken: string;
  embeddingsProblemId: string;
};

export type LtiCatalogHostProblem = {
  type: "catalog_problem";
  id: string;
  name: string;
  challenge: string;
  tags: string[];
  version: number | null;
  visibility: string | null;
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
 * Protocols the deep-link picker may reuse: owned by an org member, belonging
 * to the launching organization, and already linked to a host catalog problem.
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
    const embeddingsProblemId = String(flow.embeddingsProblemId || "").trim();
    if (!embeddingsProblemId) continue;
    if (!contentInLaunchOrganization(flow.organizationId, org)) continue;
    items.push({
      type: "protocol",
      id: flow.id,
      name: flow.name,
      challenge: flow.topic,
      publicToken: flow.publicToken,
      embeddingsProblemId,
    });
  }
  return items;
}

export function catalogHostProblemsForPicker(
  problems: readonly (FlowcfgReadyCatalogProblem | FlowcfgCatalogProblem)[],
): LtiCatalogHostProblem[] {
  const items: LtiCatalogHostProblem[] = [];
  for (const row of problems) {
    const id = String(row.id || "").trim();
    if (!id) continue;
    items.push({
      type: "catalog_problem",
      id,
      name: String(row.title || "").trim() || id,
      challenge: String(row.statement || "").trim(),
      tags: row.tags ?? [],
      version: "published_version" in row ? row.published_version ?? row.version : row.version ?? null,
      visibility: "visibility" in row ? row.visibility ?? null : null,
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
