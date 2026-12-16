export const ILE_SPEECH_TOOL_NAME = "speech-segment";

export type IleSpeechSegmentEvent = "start" | "stop";

export interface IleSpeechSegmentPayload {
  type: "uncertain_systems_ile_speech_segment";
  event: IleSpeechSegmentEvent;
  session_id: string;
  segment_duration_ms?: number;
  transcript_snapshot?: string;
  timestamp_ms: number;
  at: string;
}

export function buildIleSpeechSegmentPayload(input: {
  event: IleSpeechSegmentEvent;
  sessionId: string;
  segmentDurationMs?: number;
  transcriptSnapshot?: string;
  timestampMs?: number;
}): IleSpeechSegmentPayload {
  const timestampMs = input.timestampMs ?? Date.now();
  return {
    type: "uncertain_systems_ile_speech_segment",
    event: input.event,
    session_id: input.sessionId,
    segment_duration_ms:
      input.event === "stop" && typeof input.segmentDurationMs === "number"
        ? Math.max(0, Math.trunc(input.segmentDurationMs))
        : undefined,
    transcript_snapshot:
      input.transcriptSnapshot?.trim() ? input.transcriptSnapshot.trim().slice(0, 2000) : undefined,
    timestamp_ms: timestampMs,
    at: new Date(timestampMs).toISOString(),
  };
}
