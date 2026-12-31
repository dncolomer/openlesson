import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { canvasWorkIsReady } from "@/lib/activity-editor/draft";
import { getActivityEditorDraftByRaw, updateActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import { activityEditorReadyPath } from "@/lib/activity-editor/paths";
import { activityPublishedFromDraft } from "@/lib/activity-editor/published";
import { resolveDeepLinkSelection } from "@/lib/lti/deep-link-select";
import { readLtiFormBody } from "@/lib/lti/form-body";
import { completeDeepLinkHandoff, publicHandoffState } from "@/lib/lti/handoff-store";
import { handoffTokenFromRequest, verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";
import { audienceFromSession } from "@/lib/audience/session";
import { signedLaunchAuthorReturnUrl } from "@/lib/signed-launch/result";
import { postSignedLaunchWebhook } from "@/lib/signed-launch/webhook";
import { getVerificationFlowById } from "@/lib/protocols/verification-flow-repository";
import { parseProblemVersion } from "@/lib/problems/session-pin";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const parsed = await verifyDeepLinkHandoffToken(handoffTokenFromRequest(req));
    if (!parsed?.session.instructor) return jsonError(403, "Instructor launch required");
    const body = await readLtiFormBody(req);
    const selected = await resolveDeepLinkSelection(
      body,
      parsed.session.organizationId,
      audienceFromSession(parsed.session),
    );
    if (!selected.ok) return jsonError(selected.status, selected.message);
    const cached = await completeDeepLinkHandoff({
      handoffId: parsed.handoffId,
      launchId: parsed.launchId,
      organizationId: parsed.session.organizationId,
      item: selected.item,
      session: parsed.session,
    });
    const state = cached
      ? publicHandoffState(cached)
      : { handoffId: parsed.handoffId, status: "complete" as const, item: selected.item };
    const extras = parsed.session.signedLaunch;
    const publishedFlow =
      selected.item.type === "protocol"
        ? await getVerificationFlowById(selected.item.id)
        : null;
    const publishedVersion = parseProblemVersion(publishedFlow?.embeddingsProblemVersion);
    const returnUrl = signedLaunchAuthorReturnUrl(parsed.session, {
      ...selected.item,
      version: publishedVersion,
    });
    const draftToken = String(body.draftToken || "").trim();
    let summaryUrl: string | null = null;
    if (draftToken && selected.item.type === "protocol") {
      const record = await getActivityEditorDraftByRaw(draftToken);
      const published = activityPublishedFromDraft({
        activityId: selected.item.id,
        publicToken: selected.item.publicToken,
        name: selected.item.name || record?.payload.name,
        problem: selected.item.text || record?.payload.problem,
        durationMinutes: body.durationMinutes || record?.payload.durationMinutes,
        conversationLanguage:
          body.conversationLanguage || record?.payload.conversationLanguage,
        commands: body.commands || record?.payload.commands,
        referenceReady: record ? canvasWorkIsReady(record.payload.reference) : false,
      });
      const saved = await updateActivityEditorDraft({
        token: draftToken,
        patch: {
          published,
          sourceActivityId: selected.item.id,
          publishedVersion,
          embeddingsVersion: publishedVersion,
        },
      });
      if (saved?.payload.published) {
        summaryUrl = activityEditorReadyPath(draftToken);
      } else if (extras?.role === "author") {
        return jsonError(500, "Could not save the activity summary");
      }
    }
    if (extras?.role === "author" && selected.item.type === "protocol") {
      const activityId = selected.item.id || extras.activityId;
      await postSignedLaunchWebhook({
        url: extras.webhookUrl,
        secret: extras.webhookSecret,
        event: "activity.saved",
        payload: {
          activity_id: activityId,
          public_token: selected.item.publicToken,
          external_context_id: extras.externalContextId,
          external_user_id: extras.externalUserId,
        },
        idempotencyKey: `activity.saved:${parsed.handoffId}:${activityId || ""}`,
        organizationId: parsed.session.organizationId,
      });
    }
    return NextResponse.json({
      ...state,
      done: true,
      return_url: returnUrl,
      summary_url: summaryUrl,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish in this tab";
    return jsonError(500, message);
  }
}
