import {
  LTI_MESSAGE_DEEP_LINKING,
  LTI_MESSAGE_RESOURCE_LINK,
  LTI_MESSAGE_SUBMISSION_REVIEW,
} from "@/lib/lti/claims";
import { ltiParticipantIdentity } from "@/lib/lti/identity";
import type { LtiLaunchSession } from "@/lib/lti/session";
import {
  SIGNED_LAUNCH_DEPLOYMENT_ID,
  SIGNED_LAUNCH_PLATFORM_ID,
  type SignedLaunchClaims,
  type SignedLaunchSessionExtras,
} from "@/lib/signed-launch/types";
import { webhookSecretForJti } from "@/lib/signed-launch/token";
import { signedIssuer } from "@/lib/signed-launch/urls";

export function signedLaunchSessionFromClaims(
  claims: SignedLaunchClaims,
  extras?: { flowToken?: string | null; webhookSecret?: string },
): LtiLaunchSession {
  const issuer = signedIssuer(claims.organizationId);
  const instructor = claims.role !== "candidate";
  const flowToken = String(extras?.flowToken || "").trim() || undefined;
  const messageType =
    claims.role === "author"
      ? LTI_MESSAGE_DEEP_LINKING
      : claims.role === "reviewer"
        ? LTI_MESSAGE_SUBMISSION_REVIEW
        : LTI_MESSAGE_RESOURCE_LINK;
  const signedLaunch: SignedLaunchSessionExtras = {
    role: claims.role,
    externalUserId: claims.externalUserId,
    externalContextId: claims.externalContextId,
    returnUrl: claims.returnUrl,
    webhookUrl: claims.webhookUrl,
    webhookSecret: extras?.webhookSecret || webhookSecretForJti(claims.jti),
    activityId: claims.activityId,
  };
  return {
    launchId: claims.jti,
    platformId: SIGNED_LAUNCH_PLATFORM_ID,
    organizationId: claims.organizationId,
    issuer,
    clientId: claims.organizationId,
    sub: claims.externalUserId,
    identity: ltiParticipantIdentity(issuer, claims.externalUserId),
    displayName: claims.displayName,
    email: "",
    instructor,
    contextId: claims.externalContextId,
    deploymentId: SIGNED_LAUNCH_DEPLOYMENT_ID,
    resourceLinkId: claims.activityId || claims.externalContextId,
    flowToken,
    flowKind: flowToken ? "verification" : undefined,
    deepLinking: claims.returnUrl
      ? { deep_link_return_url: claims.returnUrl }
      : null,
    messageType,
    signedLaunch,
  };
}

export function isSignedLaunchSession(session: LtiLaunchSession | null | undefined): boolean {
  return Boolean(session?.signedLaunch?.role);
}
