import type { LtiLaunchSession } from "@/lib/lti/session";
import {
  ltiActivityScoreGiven,
  ltiAgsComment,
  ltiUnsysScores,
} from "@/lib/lti/unsys-score";
import type { StoredFlowEmbedding } from "@/lib/flow-embedding-store";
import { isSignedUserRole } from "@/lib/signed-launch/token";
import { postSignedLaunchWebhook, sessionStateForWebhook } from "@/lib/signed-launch/webhook";
import { recordSessionDelivery } from "@/lib/sessions/delivery-status";
import { appendReturnQuery } from "@/lib/signed-launch/urls";

export function signedLaunchCompletedWebhookPayload(input: {
  stored: StoredFlowEmbedding;
  session: LtiLaunchSession;
}) {
  const extras = input.session.signedLaunch;
  return {
    activity_id: extras?.activityId || input.stored.flow_id,
    public_token: input.session.flowToken || null,
    external_context_id: extras?.externalContextId || input.session.contextId,
    external_user_id: extras?.externalUserId || input.session.sub,
    identity: input.session.identity,
  };
}

export function signedLaunchResultPayload(input: {
  stored: StoredFlowEmbedding;
  distances: readonly number[];
  session: LtiLaunchSession;
}) {
  const scores = ltiUnsysScores({
    latestRaw: input.stored.raw,
    distances: input.distances,
  });
  const pathAlignment = ltiActivityScoreGiven(scores.latest);
  return {
    ...signedLaunchCompletedWebhookPayload({
      stored: input.stored,
      session: input.session,
    }),
    display_name: input.session.displayName || null,
    path_alignment: pathAlignment,
    feedback_text: ltiAgsComment(scores, "signed"),
  };
}

export async function maybeDeliverSignedLaunchResult(input: {
  stored: StoredFlowEmbedding;
}): Promise<void> {
  try {
    const { readLtiLaunchSession } = await import("@/lib/lti/request-session");
    const session = await readLtiLaunchSession();
    const extras = session?.signedLaunch;
    if (!session || !extras || !isSignedUserRole(extras.role)) return;
    const identity = String(input.stored.identity || "").trim();
    if (!identity || identity !== session.identity) return;
    const payload = signedLaunchCompletedWebhookPayload({
      stored: input.stored,
      session,
    });
    const delivery = await postSignedLaunchWebhook({
      url: extras.webhookUrl,
      secret: extras.webhookSecret,
      event: "activity.completed",
      payload,
      idempotencyKey: input.stored.id,
      organizationId: session.organizationId,
    });
    await recordSessionDelivery({
      identity: identity,
      flowId: input.stored.flow_id,
      channel: "webhook",
      status: sessionStateForWebhook(delivery),
    });
  } catch (error) {
    console.error(
      "[signed-launch] result delivery failed",
      error instanceof Error ? error.message : error,
    );
  }
}

export function signedLaunchAuthorReturnUrl(
  session: LtiLaunchSession,
  item: { id?: string; publicToken?: string; type?: string; version?: number | null },
): string | null {
  const extras = session.signedLaunch;
  const base = extras?.returnUrl || session.deepLinking?.deep_link_return_url || "";
  if (!base || extras?.role !== "author") return null;
  return appendReturnQuery(base, {
    activity_id: item.id || extras.activityId,
    public_token: item.publicToken,
    external_context_id: extras.externalContextId,
    external_user_id: extras.externalUserId,
    version: item.version != null ? String(item.version) : null,
  });
}

