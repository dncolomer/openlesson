import type { SupabaseClient } from "@supabase/supabase-js";
import { queryWorkspaceProofOfWorkRows } from "@/lib/pow-api/proof-of-work";
import { withPracticePoWData } from "@/lib/verify-session/verify-session-practice";

export const TAP_CHAT_TOOL_NAME = "session-chat";
export const TAP_TRANSCRIPT_TOOL_NAME = "transcript";

export interface TapTranscriptEntry {
  role: string;
  text: string;
  at?: string;
}

export interface TapTranscriptPayload {
  type: "uncertain_systems_tap_transcript";
  tap_session_id: string;
  session_id?: string | null;
  transcript: TapTranscriptEntry[];
  duration_seconds: number;
  completed_at: string;
  /** Embedded in PoW JSON for export — not a separate DB column. */
  quality?: "pure" | "impure";
  impure?: boolean;
  session_quality?: "pure" | "impure";
  practice?: boolean;
  practice_pow?: boolean;
  pow_kind?: "practice";
  pow_label?: string;
}

export function buildTapTranscriptPayload(input: {
  tapSessionId: string;
  focusSessionId?: string | null;
  transcript: TapTranscriptEntry[];
  durationSeconds: number;
  completedAt?: string;
  /** When impure, flags are written into the PoW payload itself. */
  sessionQuality?: "pure" | "impure";
  /** Practice runs still store PoW, flagged as Practice PoW. */
  practice?: boolean;
}): TapTranscriptPayload {
  let base: TapTranscriptPayload = {
    type: "uncertain_systems_tap_transcript",
    tap_session_id: input.tapSessionId,
    session_id: input.focusSessionId ?? null,
    transcript: input.transcript,
    duration_seconds: input.durationSeconds,
    completed_at: input.completedAt ?? new Date().toISOString(),
  };
  if (input.sessionQuality === "impure") {
    base = {
      ...base,
      quality: "impure",
      impure: true,
      session_quality: "impure",
    };
  }
  if (input.practice) {
    base = withPracticePoWData(base);
  }
  return base;
}

export interface TapChatExchangePayload {
  type: "uncertain_systems_tap_chat_exchange";
  tap_session_id: string;
  focus_session_id?: string | null;
  learner_thought: string;
  helios_reply: string;
  timestamp_ms: number;
  at: string;
}

export function buildTapChatExchangePayload(input: {
  tapSessionId: string;
  focusSessionId?: string | null;
  learnerThought: string;
  heliosReply: string;
  timestampMs?: number;
}): TapChatExchangePayload {
  const timestampMs = input.timestampMs ?? Date.now();
  return {
    type: "uncertain_systems_tap_chat_exchange",
    tap_session_id: input.tapSessionId,
    focus_session_id: input.focusSessionId ?? null,
    learner_thought: input.learnerThought,
    helios_reply: input.heliosReply,
    timestamp_ms: timestampMs,
    at: new Date(timestampMs).toISOString(),
  };
}

/**
 * Flag every PoW row for a TAP session as impure inside `metadata` (no new DB column).
 * Makes session quality part of the exportable PoW data blob.
 */
export async function flagTapSessionProofOfWorkImpure(
  supabase: SupabaseClient,
  tapSessionId: string,
): Promise<number> {
  return patchTapSessionProofOfWorkMetadata(supabase, tapSessionId, {
    quality: "impure",
    impure: true,
    session_quality: "impure",
  });
}

/** Ensure every session PoW row carries Practice PoW flags in metadata. */
export async function flagTapSessionProofOfWorkPractice(
  supabase: SupabaseClient,
  tapSessionId: string,
): Promise<number> {
  return patchTapSessionProofOfWorkMetadata(
    supabase,
    tapSessionId,
    withPracticePoWData({}),
  );
}

async function patchTapSessionProofOfWorkMetadata(
  supabase: SupabaseClient,
  tapSessionId: string,
  patch: Record<string, unknown>,
): Promise<number> {
  const query = supabase
    .from("proof_of_work")
    .select("id, metadata")
    .contains("metadata", { tap_session_id: tapSessionId });

  const { data, error } = await queryWorkspaceProofOfWorkRows<{
    id: string;
    metadata: Record<string, unknown> | null;
  }>(query);

  if (error) throw new Error(error.message);
  if (!data.length) return 0;

  const results = await Promise.all(
    data.map(async (row) => {
      const nextMetadata = {
        ...(row.metadata && typeof row.metadata === "object" ? row.metadata : {}),
        ...patch,
      };
      const { error: updateError } = await supabase
        .from("proof_of_work")
        .update({ metadata: nextMetadata })
        .eq("id", row.id);
      return !updateError ? 1 : 0;
    }),
  );
  return results.reduce<number>((sum, n) => sum + n, 0);
}
