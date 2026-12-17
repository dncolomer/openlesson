import { ltiParticipantIdentity } from "@/lib/lti/identity";
import { signedIssuer } from "@/lib/signed-launch/urls";

/**
 * Partner / signed-launch identity stored on sessions and embeddings.
 * Format: `lti:https://signed.uncertain.systems/{organizationId}:{external_user_id}`
 * (organizationId is URL-encoded in the issuer path).
 */
export function signedLaunchParticipantIdentity(
  organizationId: string,
  externalUserId: string,
): string {
  return ltiParticipantIdentity(signedIssuer(organizationId), externalUserId);
}

export function parseExternalUserId(record: Record<string, unknown> | null | undefined): string {
  if (!record) return "";
  for (const key of ["external_user_id", "externalUserId"]) {
    const value = String(record[key] || "").trim();
    if (value) return value;
  }
  return "";
}
