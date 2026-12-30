import { activityEditorPayloadFromProtocol } from "@/lib/activity-editor/from-protocol";
import { sessionCanAuthorActivities } from "@/lib/activity-editor/author-session";
import type { ActivityEditorDraftRecord } from "@/lib/activity-editor/draft";
import { createActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import {
  activityEditorBoardPath,
  activityEditorPath,
  activityEditorReferencePath,
} from "@/lib/activity-editor/paths";
import { isUsableDeepLinkLaunch, signDeepLinkHandoffToken } from "@/lib/lti/handoff";
import { createDeepLinkHandoff } from "@/lib/lti/handoff-store";
import type { LtiLaunchSession } from "@/lib/lti/session";
import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { flowLinkDefinesReference, listFlowLinksForFlow } from "@/lib/protocols/flow-links";
import { getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";

export type MintActivityEditorDraftResult =
  | {
      ok: true;
      token: string;
      record: ActivityEditorDraftRecord;
      url: string;
      boardUrl: string;
      referenceUrl: string;
    }
  | { ok: false; status: number; message: string };

async function referenceReadyForProtocol(input: {
  protocolId: string;
  ownerUserId: string | null;
}): Promise<boolean> {
  const ownerUserId = String(input.ownerUserId || "").trim();
  if (!ownerUserId) return false;
  try {
    const links = await listFlowLinksForFlow({
      ownerUserId,
      flowId: input.protocolId,
    });
    return links.some((link) => flowLinkDefinesReference(link.label));
  } catch {
    return false;
  }
}

export async function resolveProtocolForAuthoring(input: {
  organizationId: string;
  activityId?: string | null;
  publicToken?: string | null;
}) {
  const activityId = String(input.activityId || "").trim();
  const publicToken = String(input.publicToken || "").trim();
  if (activityId) {
    return getAgentProtocol(null, activityId, undefined, input.organizationId);
  }
  if (!publicToken) return null;
  const flow = await getVerificationFlowByToken(publicToken);
  if (!flow) return null;
  return getAgentProtocol(null, flow.id, undefined, input.organizationId);
}

export async function mintActivityEditorDraftForSession(input: {
  session: LtiLaunchSession | null;
  activityId?: string | null;
  publicToken?: string | null;
}): Promise<MintActivityEditorDraftResult> {
  const session = input.session;
  if (!sessionCanAuthorActivities(session) || !session) {
    return {
      ok: false,
      status: 401,
      message: "A signed author launch or an instructor launch is required to open the editor",
    };
  }
  const organizationId = String(session.organizationId || "").trim();
  const activityId = String(input.activityId || "").trim();
  const publicToken = String(input.publicToken || "").trim();
  let seeded: ReturnType<typeof activityEditorPayloadFromProtocol> = {};
  if (activityId || publicToken) {
    const protocol = await resolveProtocolForAuthoring({
      organizationId,
      activityId,
      publicToken,
    });
    if (!protocol) {
      return { ok: false, status: 404, message: "Activity not found in this organization" };
    }
    const referenceReady = await referenceReadyForProtocol({
      protocolId: protocol.id,
      ownerUserId: protocol.owner_user_id,
    });
    seeded = activityEditorPayloadFromProtocol({ protocol, referenceReady });
  }

  let handoffToken = "";
  let handoffId = "";
  if (isUsableDeepLinkLaunch(session)) {
    const handoff = await createDeepLinkHandoff(session);
    handoffId = handoff.handoffId;
    handoffToken = await signDeepLinkHandoffToken({
      session,
      handoffId: handoff.handoffId,
    });
  }

  const minted = await createActivityEditorDraft({
    organizationId,
    payload: {
      ...seeded,
      handoffToken,
      handoffId,
      organizationId,
      theme: session.theme ?? null,
    },
  });
  return {
    ok: true,
    token: minted.token,
    record: minted.record,
    url: activityEditorPath(minted.token),
    boardUrl: activityEditorBoardPath(minted.token),
    referenceUrl: activityEditorReferencePath(minted.token),
  };
}
