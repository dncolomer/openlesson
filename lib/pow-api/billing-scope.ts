import type { SupabaseClient } from "@supabase/supabase-js";
import type { UploadWorkspaceProofOfWorkWorkspace } from "@/lib/pow-api/upload-proof-of-work";

export function stubBillingScope(input: {
  userId?: string | null;
  organizationId?: string | null;
}): UploadWorkspaceProofOfWorkWorkspace {
  return {
    id: "",
    user_id: input.userId || null,
    organization_id: input.organizationId || null,
  };
}

export async function loadBillingWorkspaceForProof(
  _supabase: SupabaseClient,
  input: {
    ownerUserId?: string | null;
    organizationId?: string | null;
  },
): Promise<UploadWorkspaceProofOfWorkWorkspace> {
  return stubBillingScope({
    userId: input.ownerUserId || null,
    organizationId: input.organizationId || null,
  });
}

export async function billingWorkspaceFromTapAccess(access: {
  supabase: SupabaseClient;
  ownerUserId?: string | null;
  workspaceOwnerUserId?: string | null;
  organizationId?: string | null;
  userId?: string | null;
}): Promise<UploadWorkspaceProofOfWorkWorkspace> {
  return loadBillingWorkspaceForProof(access.supabase, {
    ownerUserId: access.ownerUserId || access.workspaceOwnerUserId || access.userId || null,
    organizationId: access.organizationId || null,
  });
}
