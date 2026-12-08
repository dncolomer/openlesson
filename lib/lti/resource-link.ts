import { parseCustomClaim, textClaim } from "@/lib/lti/claims";
import type { ProductFlowKind } from "@/lib/product-flow";

export type LtiResourceTarget =
  | { kind: "flow"; flowToken: string; flowKind?: ProductFlowKind }
  | { kind: "region"; regionId: string }
  | { kind: "create_region" };

const FLOW_PATH = /^\/(s|v|c)\/([^/?#]+)/i;

function kindFromPrefix(prefix: string): ProductFlowKind | undefined {
  const key = prefix.toLowerCase();
  if (key === "v" || key === "s" || key === "c") return "verification";
  return undefined;
}

export function customValue(
  custom: Record<string, string>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const direct = custom[key];
    if (direct) return direct;
    const underscored = custom[key.replace(/-/g, "_")];
    if (underscored) return underscored;
  }
  return "";
}

export function flowTokenFromTargetLinkUri(targetLinkUri: string): {
  token: string;
  flowKind?: ProductFlowKind;
} | null {
  try {
    const url = new URL(targetLinkUri);
    const match = FLOW_PATH.exec(url.pathname);
    if (!match) return null;
    const token = decodeURIComponent(match[2] || "").trim();
    if (!token) return null;
    return { token, flowKind: kindFromPrefix(match[1] || "") };
  } catch {
    const match = FLOW_PATH.exec(targetLinkUri);
    if (!match) return null;
    const token = decodeURIComponent(match[2] || "").trim();
    if (!token) return null;
    return { token, flowKind: kindFromPrefix(match[1] || "") };
  }
}

export function ltiResourceTarget(input: {
  custom?: unknown;
  targetLinkUri?: unknown;
}): LtiResourceTarget | null {
  const custom = parseCustomClaim(input.custom);
  const action = customValue(custom, "action", "lti_action").toLowerCase();
  if (action === "create_region" || action === "create-region") {
    return { kind: "create_region" };
  }
  const regionId = customValue(custom, "region_id", "regionId");
  if (regionId) return { kind: "region", regionId };
  const flowToken = customValue(custom, "flow_token", "flowToken", "public_token");
  if (flowToken) return { kind: "flow", flowToken };
  const fromUri = flowTokenFromTargetLinkUri(textClaim(input.targetLinkUri));
  if (fromUri) return { kind: "flow", flowToken: fromUri.token, flowKind: fromUri.flowKind };
  return null;
}

export function ownerInOrganization(
  ownerUserId: string | null | undefined,
  orgMemberIds: readonly string[],
): boolean {
  const owner = String(ownerUserId || "").trim();
  if (!owner) return false;
  return orgMemberIds.some((id) => String(id || "").trim() === owner);
}

/**
 * A knowledge region is in the launch org when it has organization_id set to that
 * org. Rows without organization_id fall back to owner membership (legacy).
 */
export function regionInLaunchOrganization(
  row: { owner_user_id?: unknown; organization_id?: unknown },
  input: { organizationId: string; memberIds: readonly string[] },
): boolean {
  const regionOrg = String(row.organization_id || "").trim();
  const launchOrg = String(input.organizationId || "").trim();
  if (regionOrg) return Boolean(launchOrg) && regionOrg === launchOrg;
  return ownerInOrganization(String(row.owner_user_id || ""), input.memberIds);
}

/** A protocol is in the launch org when its organizationId matches; otherwise owner membership. */
export function protocolInLaunchOrganization(
  flow: { ownerUserId?: string | null; organizationId?: string | null },
  input: { organizationId: string; memberIds: readonly string[] },
): boolean {
  const flowOrg = String(flow.organizationId || "").trim();
  const launchOrg = String(input.organizationId || "").trim();
  if (flowOrg) return Boolean(launchOrg) && flowOrg === launchOrg;
  return ownerInOrganization(flow.ownerUserId, input.memberIds);
}
