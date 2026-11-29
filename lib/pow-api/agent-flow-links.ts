import { createdByApiKeyId } from "@/lib/pow-api/auth";
import {
  getAgentProtocol,
  type PresentedAgentProtocol,
} from "@/lib/pow-api/agent-flow-management";
import type { AuthContext } from "@/lib/pow-api/types";
import {
  createFlowLink,
  deleteFlowLink,
  flowLinkPublicPath,
  listFlowLinksForFlow,
  type FlowLink,
} from "@/lib/protocols/flow-links";
import {
  interfaceTokenUrl,
  mintInterfaceToken,
} from "@/lib/interface-tokens";
import { ProtocolSettingsError } from "@/lib/organization/protocol-settings";

function requireProtocol(
  protocol: PresentedAgentProtocol | null,
): PresentedAgentProtocol {
  if (!protocol) throw new ProtocolSettingsError(404, "Protocol not found");
  return protocol;
}

export function presentFlowLink(link: FlowLink, origin: string) {
  const path = flowLinkPublicPath(link.publicToken);
  return {
    id: link.id,
    protocol_id: link.flowId,
    label: link.label,
    token: link.publicToken,
    path,
    url: `${String(origin || "").replace(/\/$/, "")}${path}`,
    created_at: link.createdAt,
  };
}

export async function listAgentProtocolLinks(input: {
  auth: AuthContext;
  organizationId: string;
  protocolId: string;
  origin: string;
}) {
  const protocol = requireProtocol(
    await getAgentProtocol(
      undefined,
      input.protocolId,
      String(input.auth.user_id || ""),
      input.organizationId,
    ),
  );
  const ownerUserId = String(protocol.owner_user_id || input.auth.user_id || "");
  const links = await listFlowLinksForFlow({
    ownerUserId,
    flowId: protocol.id,
  });
  return { links: links.map((link) => presentFlowLink(link, input.origin)) };
}

export async function createAgentProtocolLink(input: {
  auth: AuthContext;
  organizationId: string;
  protocolId: string;
  body: Record<string, unknown>;
  origin: string;
}) {
  const protocol = requireProtocol(
    await getAgentProtocol(
      undefined,
      input.protocolId,
      String(input.auth.user_id || ""),
      input.organizationId,
    ),
  );
  const ownerUserId = String(protocol.owner_user_id || input.auth.user_id || "");
  if (!ownerUserId) throw new ProtocolSettingsError(400, "Protocol has no owner");
  const link = await createFlowLink({
    ownerUserId,
    flowId: protocol.id,
    label: input.body.label,
  });
  return { link: presentFlowLink(link, input.origin) };
}

export async function deleteAgentProtocolLink(input: {
  auth: AuthContext;
  organizationId: string;
  protocolId: string;
  linkId: string;
}) {
  const protocol = requireProtocol(
    await getAgentProtocol(
      undefined,
      input.protocolId,
      String(input.auth.user_id || ""),
      input.organizationId,
    ),
  );
  const ownerUserId = String(protocol.owner_user_id || input.auth.user_id || "");
  const deleted = await deleteFlowLink({ ownerUserId, linkId: input.linkId });
  if (!deleted) throw new ProtocolSettingsError(404, "Protocol link not found");
  return { deleted: true, link_id: input.linkId, protocol_id: protocol.id };
}

export async function mintProtocolPrepareBoard(input: {
  origin: string;
  auth: AuthContext;
  organizationId: string;
  protocolId: string;
  body: Record<string, unknown>;
}) {
  const protocol = requireProtocol(
    await getAgentProtocol(
      undefined,
      input.protocolId,
      String(input.auth.user_id || ""),
      input.organizationId,
    ),
  );
  const minted = await mintInterfaceToken({
    kind: "prepare_board",
    organizationId: input.organizationId,
    protocolId: protocol.id,
    createdByApiKeyId: createdByApiKeyId(input.auth),
    expiresInHours: input.body.expires_in_hours ?? input.body.expiresInHours,
  });
  return {
    url: interfaceTokenUrl(input.origin, "prepare_board", minted.token),
    token: minted.token,
    expires_at: minted.record.expiresAt,
    protocol_id: protocol.id,
  };
}
