/**
 * Owner-only withdrawal: delete stored traces, leftover files, and embeddings by study code.
 * New proof-of-work rows have no BlobStore file (payload jsonb).
 */

import { getBlobStore } from "@/lib/ai/blob-store";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeStudyCode } from "@/lib/study-code";

export async function deleteWorkTracesByStudyCode(input: {
  ownerUserId: string;
  studyCode: string;
}): Promise<{
  embeddings: number;
  proofOfWork: number;
  files: number;
  sessions: number;
}> {
  const ownerUserId = String(input.ownerUserId || "").trim();
  const studyCode = normalizeStudyCode(input.studyCode);
  if (!ownerUserId) throw new Error("owner is required");
  if (!studyCode) throw new Error("study_code is required");

  const supabase = createAdminClient();
  const store = getBlobStore();
  const counts = { embeddings: 0, proofOfWork: 0, files: 0, sessions: 0 };

  const { data: embeddings } = await supabase
    .from("session_embeddings")
    .select("id")
    .eq("owner_user_id", ownerUserId)
    .eq("study_code", studyCode);
  const embeddingIds = (embeddings || []).map((row) => String(row.id));
  if (embeddingIds.length) {
    await supabase.from("session_embedding_vectors").delete().in("session_embedding_id", embeddingIds);
    const { error } = await supabase
      .from("session_embeddings")
      .delete()
      .eq("owner_user_id", ownerUserId)
      .eq("study_code", studyCode);
    if (!error) counts.embeddings = embeddingIds.length;
  }

  const { data: sessions } = await supabase
    .from("sessions")
    .select("id")
    .eq("user_id", ownerUserId)
    .contains("metadata", { study_code: studyCode });
  const sessionIds = (sessions || []).map((row) => String(row.id)).filter(Boolean);

  const { data: powByMeta } = await supabase
    .from("proof_of_work")
    .select("id, xai_file_id")
    .eq("user_id", ownerUserId)
    .contains("metadata", { study_code: studyCode });
  const powRows = [...(powByMeta || [])];
  if (sessionIds.length) {
    const { data: powBySession } = await supabase
      .from("proof_of_work")
      .select("id, xai_file_id")
      .in("session_id", sessionIds);
    for (const row of powBySession || []) powRows.push(row);
  }

  const seenPow = new Set<string>();
  const fileIds = new Set<string>();
  for (const row of powRows) {
    const id = String(row.id || "");
    if (!id || seenPow.has(id)) continue;
    seenPow.add(id);
    const fileId = String(row.xai_file_id || "").trim();
    if (fileId) fileIds.add(fileId);
  }

  for (const fileId of fileIds) {
    try {
      if (await store.delete(fileId)) counts.files += 1;
    } catch {
      /* continue */
    }
  }

  if (seenPow.size) {
    const { error } = await supabase.from("proof_of_work").delete().in("id", [...seenPow]);
    if (!error) counts.proofOfWork = seenPow.size;
  }

  if (sessionIds.length) {
    const { error } = await supabase.from("sessions").delete().in("id", sessionIds);
    if (!error) counts.sessions = sessionIds.length;
  }

  return counts;
}
