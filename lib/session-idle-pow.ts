export const ILE_IDLE_TOOL_NAME = "idle-heartbeat";

export interface IleIdleHeartbeatPayload {
  type: "uncertain_systems_ile_idle_heartbeat";
  session_id: string;
  idle_duration_ms: number;
  has_pending_transcription: boolean;
  timestamp_ms: number;
  at: string;
}

export function buildIleIdleHeartbeatPayload(input: {
  sessionId: string;
  idleDurationMs: number;
  hasPendingTranscription?: boolean;
  timestampMs?: number;
}): IleIdleHeartbeatPayload {
  const timestampMs = input.timestampMs ?? Date.now();
  return {
    type: "uncertain_systems_ile_idle_heartbeat",
    session_id: input.sessionId,
    idle_duration_ms: Math.max(0, Math.trunc(input.idleDurationMs)),
    has_pending_transcription: Boolean(input.hasPendingTranscription),
    timestamp_ms: timestampMs,
    at: new Date(timestampMs).toISOString(),
  };
}
