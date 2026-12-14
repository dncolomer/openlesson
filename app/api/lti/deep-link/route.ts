import { NextRequest, NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/app-url";
import { jsonError } from "@/lib/api-error-envelope";
import { deepLinkContentItem, deepLinkReturnForm, signDeepLinkingResponse } from "@/lib/lti/deep-link";
import { resolveDeepLinkSelection } from "@/lib/lti/deep-link-select";
import { importLtiPrivateKey } from "@/lib/lti/keys";
import { readLtiFormBody } from "@/lib/lti/form-body";
import { audienceFromSession } from "@/lib/audience/session";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { getOrCreateToolKeys } from "@/lib/lti/store";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const session = await readLtiLaunchSession();
    if (!session?.instructor) return jsonError(403, "Instructor launch required");
    if (!session.deepLinking?.deep_link_return_url) {
      return jsonError(400, "Deep Linking return URL is missing");
    }
    const body = await readLtiFormBody(req);
    const selected = await resolveDeepLinkSelection(
      body,
      session.organizationId,
      audienceFromSession(session),
    );
    if (!selected.ok) return jsonError(selected.status, selected.message);
    const keys = await getOrCreateToolKeys();
    const key = keys[0];
    if (!key) return jsonError(500, "Tool key is missing");
    const jwt = await signDeepLinkingResponse({
      clientId: session.clientId,
      platformIssuer: session.issuer,
      deploymentId: session.deploymentId,
      settings: session.deepLinking,
      contentItems: [deepLinkContentItem(getAppOrigin(req), selected.item)],
      privateKey: await importLtiPrivateKey(key.privateJwk),
      kid: key.kid,
    });
    return new NextResponse(deepLinkReturnForm(session.deepLinking.deep_link_return_url, jwt), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Deep Linking failed";
    return jsonError(500, message);
  }
}
