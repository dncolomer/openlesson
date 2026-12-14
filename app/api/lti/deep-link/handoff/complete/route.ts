import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { resolveDeepLinkSelection } from "@/lib/lti/deep-link-select";
import { readLtiFormBody } from "@/lib/lti/form-body";
import { completeDeepLinkHandoff, publicHandoffState } from "@/lib/lti/handoff-store";
import { handoffTokenFromRequest, verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";
import { audienceFromSession } from "@/lib/audience/session";
import { signedLaunchAuthorReturnUrl } from "@/lib/signed-launch/result";
import { postSignedLaunchWebhook } from "@/lib/signed-launch/webhook";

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
    const returnUrl = signedLaunchAuthorReturnUrl(parsed.session, selected.item);
    if (extras?.role === "author") {
      const activityId = selected.item.type === "protocol" ? selected.item.id : extras.activityId;
      await postSignedLaunchWebhook({
        url: extras.webhookUrl,
        secret: extras.webhookSecret,
        event: "activity.saved",
        payload: {
          activity_id: activityId,
          public_token: selected.item.type === "protocol" ? selected.item.publicToken : null,
          external_context_id: extras.externalContextId,
          external_user_id: extras.externalUserId,
        },
        idempotencyKey: `activity.saved:${parsed.handoffId}:${activityId || ""}`,
        organizationId: parsed.session.organizationId,
      });
    }
    return NextResponse.json({ ...state, done: true, return_url: returnUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish in this tab";
    return jsonError(500, message);
  }
}
