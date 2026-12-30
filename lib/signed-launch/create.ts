import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { normalizePartnerReturnUrl, normalizeWebhookUrl } from "@/lib/pow-api/tap-link-config";
import { normalizePartnerReturnLabel } from "@/lib/signed-launch/partner-return";
import { returnUrlMatchesOrgFrameAncestors } from "@/lib/signed-launch/return-url-allowlist";
import {
  parseSignedLaunchRole,
  signedLaunchExpiresInError,
  signedLaunchTtlMs,
  signSignedLaunchToken,
} from "@/lib/signed-launch/token";
import { signedLaunchUrl } from "@/lib/signed-launch/urls";
import type { SignedLaunchRole } from "@/lib/signed-launch/types";

export type CreateSignedLaunchInput = {
  organizationId: string;
  origin: string;
  body: Record<string, unknown>;
};

export type CreateSignedLaunchResult =
  | {
      ok: true;
      launch: {
        launch_url: string;
        expires_at: string;
        role: SignedLaunchRole;
        activity_id: string | null;
        webhook_secret: string | null;
      };
    }
  | { ok: false; status: number; message: string };

function field(body: Record<string, unknown>, ...keys: string[]): unknown {
  for (const key of keys) {
    if (key in body) return body[key];
  }
  return undefined;
}

export async function createSignedLaunch(
  input: CreateSignedLaunchInput,
): Promise<CreateSignedLaunchResult> {
  const role = parseSignedLaunchRole(field(input.body, "role"));
  if (!role) {
    return { ok: false, status: 400, message: "role must be author, user, or reviewer" };
  }
  const externalUserId = String(
    field(input.body, "external_user_id", "externalUserId") || "",
  ).trim();
  if (!externalUserId) {
    return { ok: false, status: 400, message: "external_user_id is required" };
  }
  const externalContextId = String(
    field(input.body, "external_context_id", "externalContextId") || "",
  ).trim();
  if (!externalContextId) {
    return { ok: false, status: 400, message: "external_context_id is required" };
  }
  const displayName = String(
    field(input.body, "display_name", "displayName") || externalUserId,
  ).trim();
  const activityId = String(
    field(input.body, "activity_id", "activityId", "protocol_id", "protocolId") || "",
  ).trim();
  if ((role === "user" || role === "reviewer") && !activityId) {
    return { ok: false, status: 400, message: "activity_id is required for this role" };
  }
  const returnUrlRaw = field(input.body, "return_url", "returnUrl");
  const returnUrl = returnUrlRaw == null || returnUrlRaw === "" ? null : normalizePartnerReturnUrl(returnUrlRaw);
  if (returnUrlRaw && !returnUrl) {
    return {
      ok: false,
      status: 400,
      message:
        process.env.NODE_ENV === "production"
          ? "return_url must be a public https URL"
          : "return_url must be a public http(s) URL",
    };
  }
  if ((role === "author" || role === "user") && !returnUrl) {
    return { ok: false, status: 400, message: "return_url is required for this role" };
  }
  if (returnUrl && !(await returnUrlMatchesOrgFrameAncestors(input.organizationId, returnUrl))) {
    return {
      ok: false,
      status: 400,
      message: "return_url origin is not on this organization's allowed domain list",
    };
  }
  const returnLabel = normalizePartnerReturnLabel(
    field(input.body, "return_label", "returnLabel"),
  );
  const webhookRaw = field(input.body, "webhook_url", "webhookUrl");
  const webhookUrl = webhookRaw == null || webhookRaw === "" ? null : normalizeWebhookUrl(webhookRaw);
  if (webhookRaw && !webhookUrl) {
    return { ok: false, status: 400, message: "webhook_url must be a public http(s) URL" };
  }

  if (activityId) {
    const protocol = await getAgentProtocol(
      null,
      activityId,
      undefined,
      input.organizationId,
    );
    if (!protocol) {
      return { ok: false, status: 404, message: "Activity not found in this organization" };
    }
  }

  const expiresIn = field(input.body, "expires_in", "expiresIn", "expires_in_seconds", "expiresInSeconds");
  const expiresError = signedLaunchExpiresInError(expiresIn);
  if (expiresError) return { ok: false, status: 400, message: expiresError };
  const ttlMs = signedLaunchTtlMs(expiresIn);
  const minted = await signSignedLaunchToken({
    organizationId: input.organizationId,
    role,
    externalUserId,
    displayName,
    externalContextId,
    activityId: activityId || null,
    returnUrl,
    returnLabel,
    webhookUrl,
    ttlMs,
  });
  return {
    ok: true,
    launch: {
      launch_url: signedLaunchUrl(input.origin, minted.token),
      expires_at: new Date(minted.claims.exp * 1000).toISOString(),
      role,
      activity_id: activityId || null,
      webhook_secret: webhookUrl ? minted.webhookSecret : null,
    },
  };
}
