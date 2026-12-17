import { LTI_IDENTITY_PREFIX, ltiParticipantIdentity, ltiSubjectFromIdentity } from "@/lib/lti/identity";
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

/** Recover the partner id stored in a session or embedding identity. */
export function externalUserIdFromStoredIdentity(
  identity: string | null | undefined,
  organizationId: string,
): string {
  const id = String(identity || "").trim();
  if (!id) return "";
  const signed = ltiSubjectFromIdentity(id, signedIssuer(organizationId));
  if (signed) return signed;
  if (id.startsWith(LTI_IDENTITY_PREFIX)) {
    const rest = id.slice(LTI_IDENTITY_PREFIX.length);
    const colon = rest.lastIndexOf(":");
    if (colon >= 0) return rest.slice(colon + 1).trim();
  }
  return id;
}
