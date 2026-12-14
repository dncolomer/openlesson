import { createActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import { activityEditorPath } from "@/lib/activity-editor/paths";
import { createDeepLinkHandoff } from "@/lib/lti/handoff-store";
import { signDeepLinkHandoffToken } from "@/lib/lti/handoff";
import { ltiInstructorResultsPath, ltiLearnerPreviewPath } from "@/lib/lti/session";
import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { readSignedLaunchRecord } from "@/lib/signed-launch/durable-store";
import { consumeSignedLaunchToken, isSignedUserRole } from "@/lib/signed-launch/token";
import { signedLaunchSessionFromClaims } from "@/lib/signed-launch/session";
import type { LtiLaunchSession } from "@/lib/lti/session";

export type ConsumeSignedLaunchResult =
  | { ok: true; session: LtiLaunchSession; redirectPath: string }
  | { ok: false; status: number; message: string };

async function publicTokenForActivity(
  organizationId: string,
  activityId: string | null,
): Promise<string | null> {
  const id = String(activityId || "").trim();
  if (!id) return null;
  const protocol = await getAgentProtocol(null, id, undefined, organizationId);
  return protocol?.public_token ? String(protocol.public_token) : null;
}

export async function consumeSignedLaunch(input: {
  token: string;
}): Promise<ConsumeSignedLaunchResult> {
  const claims = await consumeSignedLaunchToken(input.token);
  if (!claims) {
    return { ok: false, status: 410, message: "Launch link is invalid, expired, or already used" };
  }
  const flowToken = await publicTokenForActivity(claims.organizationId, claims.activityId);
  if ((isSignedUserRole(claims.role) || claims.role === "reviewer") && !flowToken) {
    return { ok: false, status: 404, message: "Activity not found in this organization" };
  }
  const stored = await readSignedLaunchRecord(claims.jti);
  const session = signedLaunchSessionFromClaims(claims, {
    flowToken,
    webhookSecret: stored?.webhookSecret,
  });

  if (claims.role === "author") {
    if (!session.deepLinking?.deep_link_return_url) {
      return { ok: false, status: 400, message: "return_url is required for author launches" };
    }
    const handoff = await createDeepLinkHandoff(session);
    const handoffToken = await signDeepLinkHandoffToken({
      session,
      handoffId: handoff.handoffId,
    });
    const minted = await createActivityEditorDraft({
      organizationId: session.organizationId,
      payload: {
        handoffToken,
        handoffId: handoff.handoffId,
        organizationId: session.organizationId,
        theme: session.theme ?? null,
      },
    });
    return {
      ok: true,
      session,
      redirectPath: activityEditorPath(minted.token),
    };
  }

  if (!flowToken) {
    return { ok: false, status: 404, message: "Activity not found in this organization" };
  }
  if (claims.role === "reviewer") {
    return { ok: true, session, redirectPath: ltiInstructorResultsPath(flowToken) };
  }
  return { ok: true, session, redirectPath: ltiLearnerPreviewPath(flowToken) };
}
