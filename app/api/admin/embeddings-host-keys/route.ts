/**
 * Platform-admin: store the embeddings-service org key on an app organization.
 * Never returns the secret. Never logs it.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requirePlatformAdmin } from "@/lib/admin/require-platform-admin";
import {
  listEmbeddingsHostKeyPublic,
  setOrgEmbeddingsHostKey,
} from "@/lib/embeddings/org-host-key";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return auth.response;
  try {
    const organizations = await listEmbeddingsHostKeyPublic();
    return NextResponse.json({ organizations });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list organizations";
    return jsonError(500, message);
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return auth.response;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const organization = await setOrgEmbeddingsHostKey({
      organizationId: String(body.organization_id ?? body.organizationId ?? ""),
      secret: String(body.secret ?? body.api_key ?? body.apiKey ?? ""),
      embeddingsHostOrgId:
        body.embeddings_host_org_id === undefined && body.embeddingsHostOrgId === undefined
          ? undefined
          : String(body.embeddings_host_org_id ?? body.embeddingsHostOrgId ?? ""),
    });
    return NextResponse.json({ organization });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not store the embeddings key";
    const status = /required|start with/i.test(message) ? 400 : 500;
    return jsonError(status, message);
  }
}
