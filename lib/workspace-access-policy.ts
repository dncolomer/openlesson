/**
 * Request principal + access policy. Token guests are never the owner User.
 */

export const WORKSPACE_PRINCIPAL_KINDS = [
  "cookie_user",
  "tap_guest",
  "api_key",
] as const;

export type WorkspacePrincipalKind = (typeof WORKSPACE_PRINCIPAL_KINDS)[number];

export type WorkspacePrincipal = {
  kind: WorkspacePrincipalKind;
  subjectId: string;
  ownerUserId?: string | null;
  guestUserId?: string | null;
  organizationId?: string | null;
  isOrgAdmin?: boolean;
};

export function cookieUserPrincipal(
  userId: string,
  extras?: Partial<Pick<WorkspacePrincipal, "organizationId" | "isOrgAdmin">>,
): WorkspacePrincipal {
  return {
    kind: "cookie_user",
    subjectId: userId,
    organizationId: extras?.organizationId ?? null,
    isOrgAdmin: extras?.isOrgAdmin === true,
  };
}

/**
 * UUID for auth.users FK columns (sessions.user_id, ...).
 * Token subjects (guests) are never this value.
 */
export function persistableOwnerUserId(
  principal: WorkspacePrincipal,
): string | null {
  if (principal.kind === "cookie_user" || principal.kind === "api_key") {
    const id = String(principal.subjectId || "").trim();
    return id || null;
  }
  const owner = String(principal.ownerUserId || "").trim();
  return owner || null;
}

export function tapGuestPrincipal(input: {
  tapSessionId: string;
  subjectId: string;
}): WorkspacePrincipal {
  return {
    kind: "tap_guest",
    subjectId: String(input.subjectId || "").trim() || `tap:${input.tapSessionId}`,
  };
}
