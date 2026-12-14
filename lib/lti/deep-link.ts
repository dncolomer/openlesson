import { SignJWT } from "jose";
import type { LtiSigningKey } from "@/lib/lti/keys";
import { LTI_VERSION, type LtiDeepLinkingSettings } from "@/lib/lti/claims";
import { LTI_AGS_SUBMISSION_REVIEW } from "@/lib/lti/ags";
import { LTI_ACTIVITY_SCORE_MAXIMUM, LTI_AGS_TAG_LATEST } from "@/lib/lti/unsys-score";
import { LTI_LAUNCH_PATH } from "@/lib/lti/tool-urls";

/** LMS activity subtitle / description. */
export const LTI_DEEP_LINK_ACTIVITY_TEXT = "Verify your learning";

export type LtiDeepLinkCatalogProtocol = {
  type: "protocol";
  id: string;
  name: string;
  publicToken: string;
};

export type LtiDeepLinkCatalogRegion = {
  type: "region";
  id: string;
  name: string;
};

export type LtiDeepLinkCatalogItem =
  | LtiDeepLinkCatalogProtocol
  | LtiDeepLinkCatalogRegion
  | { type: "create_region" };

export function catalogItemFromFields(
  body: Record<string, string>,
): LtiDeepLinkCatalogItem | null {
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

export function protocolDeepLinkLineItem(title: string, resourceId: string): Record<string, unknown> {
  return {
    scoreMaximum: LTI_ACTIVITY_SCORE_MAXIMUM,
    label: title,
    resourceId,
    tag: LTI_AGS_TAG_LATEST,
    submissionReview: { ...LTI_AGS_SUBMISSION_REVIEW },
  };
}

export function deepLinkContentItem(
  origin: string,
  item: LtiDeepLinkCatalogItem,
): Record<string, unknown> {
  const base = String(origin || "").replace(/\/$/, "");
  const launch = `${base}${LTI_LAUNCH_PATH}`;
  if (item.type === "protocol") {
    return {
      type: "ltiResourceLink",
      title: item.name,
      text: LTI_DEEP_LINK_ACTIVITY_TEXT,
      url: launch,
      custom: { flow_token: item.publicToken },
      lineItem: protocolDeepLinkLineItem(item.name, item.publicToken),
    };
  }
  if (item.type === "region") {
    return {
      type: "ltiResourceLink",
      title: item.name,
      url: launch,
      custom: { region_id: item.id },
    };
  }
  return {
    type: "ltiResourceLink",
    title: "Create knowledge region",
    url: launch,
    custom: { action: "create_region" },
  };
}

/**
 * LTI 1.3 Deep Linking response: the tool signs as itself, so `iss` is the tool's
 * client_id at the platform and `aud` is the platform issuer (IMS LTI-DL 2.0, section 4.4).
 * Moodle rejects the response with "Consumer key is incorrect" when `iss` is not the client_id.
 */
export async function signDeepLinkingResponse(input: {
  /** Tool client_id registered at the platform (JWT `iss`). */
  clientId: string;
  /** Platform issuer URL (JWT `aud`). */
  platformIssuer: string;
  deploymentId: string;
  settings: LtiDeepLinkingSettings;
  contentItems: Record<string, unknown>[];
  privateKey: LtiSigningKey;
  kid?: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const jwt = new SignJWT({
    "https://purl.imsglobal.org/spec/lti/claim/message_type": "LtiDeepLinkingResponse",
    "https://purl.imsglobal.org/spec/lti/claim/version": LTI_VERSION,
    "https://purl.imsglobal.org/spec/lti/claim/deployment_id": input.deploymentId,
    "https://purl.imsglobal.org/spec/lti-dl/claim/content_items": input.contentItems,
    ...(input.settings.data
      ? { "https://purl.imsglobal.org/spec/lti-dl/claim/data": input.settings.data }
      : {}),
  })
    .setProtectedHeader({ alg: "RS256", kid: input.kid, typ: "JWT" })
    .setIssuer(input.clientId)
    .setAudience(input.platformIssuer)
    .setIssuedAt(now)
    .setExpirationTime(now + 600);
  return jwt.sign(input.privateKey);
}

export function deepLinkReturnForm(returnUrl: string, jwt: string): string {
  const action = escapeHtml(returnUrl);
  const token = escapeHtml(jwt);
  return `<!doctype html><html><body><form id="dl" method="post" action="${action}"><input type="hidden" name="JWT" value="${token}"/></form><script>document.getElementById("dl").submit()</script></body></html>`;
}

function escapeHtml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
