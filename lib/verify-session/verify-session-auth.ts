import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getTapScoreBrief,
  getTapScoreBriefForUser,
  hashPrivateToken,
  type TapScoreBrief,
} from "@/lib/verify-session/verify-session-brief";
import type { TapPostSessionMode } from "@/lib/pow-api/tap-link-config";
import type { EntryQueryParams } from "@/lib/guest-link-access";
import { resolveGuestForLinkQueryParams } from "@/lib/guest-link-query-guest";
import { createAnonymousTapGuest } from "@/lib/pow-api/anonymous-tap-guest";
import { resolveGuestLinkAttribution } from "@/lib/session-participant-identity";
import {
  GUEST_SESSION_SELECT,
  VERIFY_SESSIONS_TABLE,
  findCalibrateOrVerifySessionById,
  findCalibrateOrVerifySessionByToken,
  type CalibrateVerifyTable,
} from "@/lib/guest-session-tables";
import { UNIFIED_SESSIONS_TABLE } from "@/lib/unified-sessions";

const TAP_LINK_REVOKED_MESSAGE = "This session link has been revoked";
function isGuestLinkRevoked(status: string | null | undefined): boolean {
  return String(status || "").trim().toLowerCase() === "revoked";
}

export interface ResolvedTapSessionContext {
  supabase: ReturnType<typeof createAdminClient>;
  workspaceId: string;
  /** Participant for PoW / attribution (assigned user, null for guest, owner otherwise). */
  userId: string | null;
  guestUserId: string | null;
  assignedUserId: string | null;
  /**
   * Workspace owner (session.user_id || workspace.user_id).
   * Use for TAP brief / ownership-scoped content — not guest or assignee.
   */
  workspaceOwnerUserId: string | null;
  organizationId: string | null;
  blockId: string | null;
  focusSessionId: string | null;
  tapSessionId: string;
  sessionTable: CalibrateVerifyTable;
  postSession: TapPostSessionMode;
  redirectUrl: string | null;
  completionWebhookUrl: string | null;
  existingSession: Record<string, unknown> | null;
}

export const TAP_SESSION_SELECT = GUEST_SESSION_SELECT;

const TAP_SESSION_SELECT_NO_JOIN =
  "id, user_id, guest_user_id, assigned_user_id, organization_id, status, access_mode, public_token, private_token_hash, kind, identity, result, field_model, guest_link";

export function authContextFromTapAccess(
  access: {
    userId: string | null;
    guestUserId: string | null;
    organizationId: string | null;
  },
  keyId: string,
): import("@/lib/pow-api/types").AuthContext {
  return {
    user_id: access.guestUserId ? null : access.userId,
    guest_user_id: access.guestUserId,
    organization_id: access.organizationId,
    is_org_admin: false,
    key_id: keyId,
    scopes: ["sessions:write"],
  };
}

export function workspaceOwnerFromSession(session: {
  user_id?: string | null;
  workspaces?: { user_id?: string } | Array<{ user_id?: string }> | null;
}): string | null {
  const workspaceOwner = Array.isArray(session.workspaces)
    ? session.workspaces[0]?.user_id
    : session.workspaces?.user_id;
  return session.user_id || workspaceOwner || null;
}

/**
 * Participant identity for access + PoW attribution on a TAP link row.
 * Guest links never fall back to the workspace owner — caller must provision a guest.
 * Map-UI / cookie sessions use resolveTapSessionAccess without privateToken instead.
 */
export function participantAuthFromSession(session: {
  user_id: string | null;
  guest_user_id: string | null;
  assigned_user_id: string | null;
  workspaces?: { user_id?: string } | Array<{ user_id?: string }>;
}): { userId: string | null; guestUserId: string | null; assignedUserId: string | null } {
  if (session.assigned_user_id) {
    return {
      userId: session.assigned_user_id,
      guestUserId: null,
      assignedUserId: session.assigned_user_id,
    };
  }

  if (session.guest_user_id) {
    return {
      userId: null,
      guestUserId: session.guest_user_id,
      assignedUserId: null,
    };
  }

  // Do not attribute guest-link PoW to the workspace owner when guest is missing.
  return {
    userId: null,
    guestUserId: null,
    assignedUserId: null,
  };
}

/**
 * User id to pass to getTapScoreBriefForUser after private-token access is resolved.
 * Always the workspace owner when available so guest/assigned links do not fail ownership.
 */
export function selectTapBriefUserId(access: {
  workspaceOwnerUserId?: string | null;
  userId?: string | null;
}): string | null {
  return access.workspaceOwnerUserId || access.userId || null;
}

/**
 * Load TAP brief for an already-resolved session access context.
 * Uses workspace owner for ownership-gated brief (guest/assigned private links).
 * Cookie path falls back to getTapScoreBrief when no owner id is known.
 */
export function tapProofSessionId(access: {
  tapSessionId?: string | null;
  focusSessionId?: string | null;
}, focusSessionId?: string | null): string | null {
  return (
    String(focusSessionId || "").trim() ||
    String(access.focusSessionId || "").trim() ||
    String(access.tapSessionId || "").trim() ||
    null
  );
}

export async function loadTapScoreBriefForAccess(
  access: {
    workspaceId: string;
    workspaceOwnerUserId?: string | null;
    userId?: string | null;
  },
  focusNodeIds: string[] = [],
  focusSessionId?: string | null
) {
  const workspaceId = String(access.workspaceId || "").trim();
  const briefUserId = selectTapBriefUserId(access);
  if (!workspaceId) {
    const brief: TapScoreBrief = {
      plan: { id: "", title: "Session", root_topic: "Session", description: null, notes: null, workspace_goal: null },
      nodes: [],
      sessions: [],
      files: [],
      unusableCells: [],
    };
    return {
      userId: briefUserId || access.userId || "",
      brief,
    };
  }
  if (briefUserId) {
    return getTapScoreBriefForUser(
      workspaceId,
      briefUserId,
      focusNodeIds,
      true,
      focusSessionId
    );
  }
  return getTapScoreBrief(workspaceId, focusNodeIds, focusSessionId);
}

export async function resolveTapSessionAccess(input: {
  privateToken?: string;
  workspaceId?: string;
  tapSessionId?: string;
  blockId?: string | null;
  focusSessionId?: string | null;
  /** URL query params from the share link — select param-scoped guest subject. */
  entryQueryParams?: EntryQueryParams | null;
}): Promise<ResolvedTapSessionContext | { error: string; status: number }> {
  const privateToken = input.privateToken?.trim() || "";
  const tapSessionId = input.tapSessionId?.trim() || "";
  const entryQueryParams = input.entryQueryParams ?? {};

  if (privateToken) {
    const supabase = createAdminClient();
    const tokenHash = hashPrivateToken(privateToken);
    const found = await findCalibrateOrVerifySessionByToken(
      supabase,
      tokenHash,
      privateToken,
      TAP_SESSION_SELECT,
    );
    const session = found?.session ?? null;
    const sessionTable = found?.table;

    if (!session || !sessionTable) return { error: "Session not found", status: 404 };
    if (isGuestLinkRevoked(session.status as string | null | undefined)) {
      return { error: TAP_LINK_REVOKED_MESSAGE, status: 403 };
    }
    if (tapSessionId && session.id !== tapSessionId) {
      return { error: "Session ID does not match private link", status: 403 };
    }

    if (session.assigned_user_id) {
      const authSupabase = await createClient();
      const {
        data: { user },
      } = await authSupabase.auth.getUser();
      if (!user) return { error: "Sign in required for this session link", status: 401 };
      if (user.id !== session.assigned_user_id) {
        return { error: "This session link is assigned to another user", status: 403 };
      }
    }

    const sessionRow = session as {
      id: string;
      workspace_id: string;
      user_id: string | null;
      guest_user_id: string | null;
      assigned_user_id: string | null;
      organization_id: string | null;
      block_id: string | null;
      session_id: string | null;
      post_session?: string | null;
      redirect_url?: string | null;
      completion_webhook_url?: string | null;
      workspaces?: { user_id?: string } | Array<{ user_id?: string }> | null;
    };
    // participantAuthFromSession rejects workspaces: null — coerce to undefined.
    const sessionForAuth = {
      ...sessionRow,
      workspaces: sessionRow.workspaces ?? undefined,
    };
    const participant = participantAuthFromSession(sessionForAuth);
    const workspaceOwnerUserId = workspaceOwnerFromSession(sessionForAuth);

    let guestUserId = participant.guestUserId;
    if (!sessionRow.assigned_user_id && workspaceOwnerUserId) {
      const resolved = await resolveGuestForLinkQueryParams(supabase, {
        linkKind: "tap",
        linkId: sessionRow.id,
        workspaceId: sessionRow.workspace_id,
        organizationId: sessionRow.organization_id,
        ownerUserId: workspaceOwnerUserId,
        baseGuestUserId: sessionRow.guest_user_id,
        params: entryQueryParams,
      });
      guestUserId = resolved.guestUserId;

      // Guest share links must always have a guest subject — never owner.
      if (!guestUserId) {
        const created = await createAnonymousTapGuest(supabase, {
          workspaceId: sessionRow.workspace_id,
          organizationId: sessionRow.organization_id,
          createdByUserId: workspaceOwnerUserId,
          guestType: "anonymous_tap_link",
        });
        guestUserId = created.id;
        await supabase
          .from(UNIFIED_SESSIONS_TABLE)
          .update({ guest_user_id: guestUserId })
          .eq("id", sessionRow.id);
        sessionRow.guest_user_id = guestUserId;
      }
    }

    const attribution = resolveGuestLinkAttribution({
      guestUserId,
      assignedUserId: participant.assignedUserId,
    });
    if (!attribution.userId && !attribution.guestUserId) {
      return { error: "Session guest participant is not provisioned", status: 500 };
    }

    return {
      supabase,
      workspaceId: sessionRow.workspace_id,
      userId: attribution.userId,
      guestUserId: attribution.guestUserId,
      assignedUserId: participant.assignedUserId,
      workspaceOwnerUserId,
      organizationId: sessionRow.organization_id || null,
      blockId: sessionRow.block_id || null,
      focusSessionId: sessionRow.session_id || null,
      tapSessionId: sessionRow.id,
      sessionTable,
      postSession: (sessionRow.post_session as TapPostSessionMode) || "redirect_workspace",
      redirectUrl: sessionRow.redirect_url || null,
      completionWebhookUrl: sessionRow.completion_webhook_url || null,
      existingSession: sessionRow as unknown as Record<string, unknown>,
    };
  }

  const workspaceId = input.workspaceId?.trim() || "";
  if (!workspaceId && !tapSessionId) return { error: "workspaceId is required", status: 400 };

  const authSupabase = await createClient();
  const {
    data: { user },
  } = await authSupabase.auth.getUser();
  if (!user) return { error: "Not authenticated", status: 401 };

  if (workspaceId) {
    try {
      await getTapScoreBrief(workspaceId, input.blockId ? [input.blockId] : [], input.focusSessionId || null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Not authorized";
      const status = message === "Not authenticated" ? 401 : message === "Not authorized" ? 403 : 404;
      return { error: message, status };
    }
  }

  const supabase = createAdminClient();
  let existingSession: Record<string, unknown> | null = null;
  let sessionTable: CalibrateVerifyTable = VERIFY_SESSIONS_TABLE;

  if (tapSessionId) {
    const foundById = await findCalibrateOrVerifySessionById(
      supabase,
      tapSessionId,
      TAP_SESSION_SELECT_NO_JOIN,
    );
    const session = foundById?.session ?? null;

    if (!session || (workspaceId && session.workspace_id !== workspaceId)) {
      return { error: "Session not found", status: 404 };
    }
    if (session.assigned_user_id && session.assigned_user_id !== user.id) {
      return { error: "Not authorized", status: 403 };
    }
    if (session.user_id && session.user_id !== user.id && !session.assigned_user_id) {
      return { error: "Not authorized", status: 403 };
    }
    existingSession = session;
    sessionTable = foundById!.table;
  }

  const resolvedWorkspaceId =
    workspaceId || String(existingSession?.workspace_id || "").trim();
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", user.id)
    .maybeSingle();

  return {
    supabase,
    workspaceId: resolvedWorkspaceId,
    userId: user.id,
    guestUserId: null,
    assignedUserId: existingSession?.assigned_user_id?.toString() || null,
    workspaceOwnerUserId: user.id,
    organizationId:
      existingSession?.organization_id?.toString() ||
      profileRow?.organization_id ||
      null,
    blockId: input.blockId || existingSession?.block_id?.toString() || null,
    focusSessionId: input.focusSessionId || existingSession?.session_id?.toString() || null,
    tapSessionId: tapSessionId || "",
    sessionTable,
    postSession: (existingSession?.post_session as TapPostSessionMode) || "redirect_workspace",
    redirectUrl: (existingSession?.redirect_url as string | null) || null,
    completionWebhookUrl: (existingSession?.completion_webhook_url as string | null) || null,
    existingSession,
  };
}
