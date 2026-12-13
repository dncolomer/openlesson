import { after, NextRequest, NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/app-url";
import { jsonError } from "@/lib/api-error-envelope";
import { createLtiAuthoredProtocol } from "@/lib/lti/deep-link-author";
import { ensureProtocolAnswersModelSeed } from "@/lib/protocols/ensure-answers-model-seed";
import { deepLinkContentItem, deepLinkReturnForm, signDeepLinkingResponse } from "@/lib/lti/deep-link";
import { importLtiPrivateKey } from "@/lib/lti/keys";
import { readLtiFormBody } from "@/lib/lti/form-body";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import { getOrCreateToolKeys, organizationAdminUserId } from "@/lib/lti/store";
import type { LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";

export const runtime = "nodejs";

function catalogItemFromBody(body: Record<string, string>): LtiDeepLinkCatalogItem | null {
  const type = String(body.type || "").trim();
  if (type === "create_region") return { type: "create_region" };
  if (type === "region") {
    const id = String(body.id || "").trim();
    if (!id) return null;
    return {
      type: "region",
      id,
      name: String(body.name || "Knowledge region"),
    };
  }
  if (type === "protocol") {
    const publicToken = String(body.publicToken || body.flow_token || "").trim();
    if (!publicToken) return null;
    return {
      type: "protocol",
      id: String(body.id || publicToken),
      name: String(body.name || "Protocol"),
      publicToken,
    };
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const session = await readLtiLaunchSession();
    if (!session?.instructor) return jsonError(403, "Instructor launch required");
    if (!session.deepLinking?.deep_link_return_url) {
      return jsonError(400, "Deep Linking return URL is missing");
    }
    const body = await readLtiFormBody(req);
    let item = catalogItemFromBody(body);
    if (!item && String(body.type || "").trim() === "create_protocol") {
      const ownerUserId = await organizationAdminUserId(session.organizationId);
      if (!ownerUserId) return jsonError(400, "Organization has no owner");
      const created = await createLtiAuthoredProtocol({
        ownerUserId,
        organizationId: session.organizationId,
        title: String(body.name || "").trim(),
        problem: String(body.problem || "").trim(),
        note: String(body.note || "").trim(),
        commands: body.commands || undefined,
      });
      if (!created.ok) {
        const message =
          created.reason === "name_required"
            ? "Title is required"
            : created.reason === "challenge_required"
              ? "Problem is required"
              : "Could not create the problem";
        return jsonError(400, message);
      }
      item = {
        type: "protocol",
        id: created.flow.id,
        name: created.flow.name,
        publicToken: created.flow.publicToken,
      };
      const seedFlowId = created.flow.id;
      after(() => ensureProtocolAnswersModelSeed(seedFlowId));
    }
    if (!item) return jsonError(400, "Select a protocol or knowledge region");
    const keys = await getOrCreateToolKeys();
    const key = keys[0];
    if (!key) return jsonError(500, "Tool key is missing");
    const jwt = await signDeepLinkingResponse({
      clientId: session.clientId,
      platformIssuer: session.issuer,
      deploymentId: session.deploymentId,
      settings: session.deepLinking,
      contentItems: [deepLinkContentItem(getAppOrigin(req), item)],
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
