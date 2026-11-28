import type { NextResponse } from "next/server";
import type { User, SupabaseClient } from "@supabase/supabase-js";
import { jsonError } from "@/lib/api-error-envelope";
import { createClient } from "@/lib/supabase/server";
import { requireProductAccess } from "@/lib/api/product-access";
import {
  cookieUserPrincipal,
  type WorkspacePrincipal,
} from "@/lib/request-access-policy";

export type AuthenticatedRequest =
  | {
      ok: true;
      principal: WorkspacePrincipal;
      subjectId: string;
      /** auth.users FK only — never a token subject. */
      persistUserId: string;
      supabase: SupabaseClient;
      guestUserId?: string | null;
    }
  | { ok: false; response: NextResponse };

export function authSubjectId(
  auth: Extract<AuthenticatedRequest, { ok: true }>,
): string {
  return auth.subjectId;
}

export type CookieAuthenticatedRequest =
  | {
      ok: true;
      user: User;
      principal: WorkspacePrincipal;
      subjectId: string;
      persistUserId: string;
      supabase: SupabaseClient;
    }
  | { ok: false; response: NextResponse };

async function bindOrgBackendsForUserId(
  userId: string | null | undefined,
  email?: string | null,
) {
  try {
    const { createAdminClient } = await import("@/lib/supabase/admin");
    const { bindOrgBackendContextForUser } = await import(
      "@/lib/organization/org-backend-runtime"
    );
    await bindOrgBackendContextForUser(createAdminClient(), userId, { email });
  } catch (err) {
    console.error("[org-backends] request bind failed:", err);
  }
}

export async function requireAuthenticatedUser(): Promise<CookieAuthenticatedRequest> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: jsonError(401, "Not authenticated"),
    };
  }

  await bindOrgBackendsForUserId(user.id, user.email);

  return {
    ok: true,
    user,
    principal: cookieUserPrincipal(user.id),
    subjectId: user.id,
    persistUserId: user.id,
    supabase,
  };
}

export async function requireSessionOwnership(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string
): Promise<NextResponse | null> {
  const { data: session, error } = await supabase
    .from("sessions")
    .select("id, user_id")
    .eq("id", sessionId)
    .single();

  if (error || !session) {
    return jsonError(404, "Session not found");
  }

  if (session.user_id !== userId) {
    return jsonError(403, "Forbidden");
  }

  return null;
}

async function enforceProductAccess(
  auth: Extract<AuthenticatedRequest, { ok: true }>,
  cookieUser?: User,
): Promise<AuthenticatedRequest> {
  if (auth.principal.kind !== "cookie_user") return auth;
  if (!cookieUser) return auth;
  const access = await requireProductAccess(auth.supabase, cookieUser);
  if (!access.ok) return { ok: false, response: access.response };
  return auth;
}

export type GuardSessionOptions = {
  /** When true, sessionId must be present. */
  requireSessionId?: boolean;
  /** Enforce product entitlement for cookie-auth users. Default false. */
  requireProductAccess?: boolean;
};

/** Auth + optional session ownership for LLM/session API routes. */
export async function guardSessionRoute(
  sessionId?: string | null,
  options?: GuardSessionOptions
): Promise<AuthenticatedRequest> {
  const requireProduct = options?.requireProductAccess === true;
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth;

  if (options?.requireSessionId && !sessionId) {
    return {
      ok: false,
      response: jsonError(400, "sessionId is required"),
    };
  }

  if (sessionId) {
    const denied = await requireSessionOwnership(auth.supabase, auth.user.id, sessionId);
    if (denied) {
      return { ok: false, response: denied };
    }
  }

  const stripped = stripCookieAuth(auth);
  if (requireProduct) {
    return enforceProductAccess(stripped, auth.user);
  }

  return stripped;
}

export async function requireAuthenticatedProductUser(): Promise<AuthenticatedRequest> {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth;
  return enforceProductAccess(stripCookieAuth(auth), auth.user);
}

function stripCookieAuth(
  auth: Extract<CookieAuthenticatedRequest, { ok: true }>,
): Extract<AuthenticatedRequest, { ok: true }> {
  return {
    ok: true,
    principal: auth.principal,
    subjectId: auth.subjectId,
    persistUserId: auth.persistUserId,
    supabase: auth.supabase,
  };
}
