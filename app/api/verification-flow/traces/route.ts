import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { requireAuthenticatedUser } from "@/lib/api/require-auth";
import { deleteWorkTracesByStudyCode } from "@/lib/study-code-delete";
import { normalizeStudyCode } from "@/lib/study-code";
import { z } from "zod";

export const runtime = "nodejs";

const deleteBodySchema = z
  .object({
    study_code: z.string().optional(),
    studyCode: z.string().optional(),
  })
  .passthrough();

export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;
  const parsed = await parseJsonBody(req, deleteBodySchema);
  if (!parsed.ok) return parsed.response;
  const studyCode = normalizeStudyCode(parsed.data.study_code ?? parsed.data.studyCode);
  if (!studyCode) return jsonError(400, "study_code is required");
  try {
    const deleted = await deleteWorkTracesByStudyCode({
      ownerUserId: auth.persistUserId,
      studyCode,
    });
    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    return jsonError(500, error instanceof Error ? error.message : "Could not delete traces");
  }
}
