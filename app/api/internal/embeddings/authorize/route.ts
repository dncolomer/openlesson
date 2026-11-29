/**
 * Internal check for the Path embeddings host.
 * POST { api_key: "emb_…" } with Bearer EMBEDDINGS_INTERNAL_SECRET.
 */
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { authorizeEmbeddingsApiKey } from "@/lib/embeddings/org-keys";
import { z } from "zod";

export const runtime = "nodejs";

const bodySchema = z.object({
  api_key: z.string().min(1),
});

function embeddingsInternalSecret(): string {
  return String(process.env.EMBEDDINGS_INTERNAL_SECRET || "").trim();
}

function authorized(req: NextRequest): boolean {
  const secret = embeddingsInternalSecret();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  const bearer = header.replace(/^Bearer\s+/i, "").trim();
  if (!bearer) return false;
  const actual = Buffer.from(bearer, "utf8");
  const expected = Buffer.from(secret, "utf8");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export async function POST(req: NextRequest) {
  try {
    if (!embeddingsInternalSecret()) {
      return jsonError(503, "EMBEDDINGS_INTERNAL_SECRET is not configured");
    }
    if (!authorized(req)) return jsonError(401, "Unauthorized");

    const parsed = await parseJsonBody(req, bodySchema);
    if (!parsed.ok) return parsed.response;

    const verdict = await authorizeEmbeddingsApiKey({ apiKey: parsed.data.api_key });
    if (!verdict.ok) {
      return jsonError(verdict.status, verdict.message, verdict.code);
    }
    return NextResponse.json({
      ok: true,
      organization_id: verdict.organization_id,
      remaining: verdict.remaining,
      limit: verdict.limit,
      ...(verdict.platform ? { platform: true } : {}),
    });
  } catch (err) {
    console.error("[embeddings/authorize]", err);
    return jsonError(500, "Failed to authorize embeddings key");
  }
}
