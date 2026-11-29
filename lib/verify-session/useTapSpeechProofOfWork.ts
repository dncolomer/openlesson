"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TAP_SPEECH_SEGMENT_GAP_MS } from "@/lib/verify-session/verify-session-speech-pow";
import type { SessionPowContext } from "@/lib/session-pow-api-paths";
import { TAP_POW_API_PATHS } from "@/lib/session-pow-api-paths";
import { emitSessionPowHudEvents } from "@/lib/session-pow-log";
import { postTutoringSpeech } from "@/lib/tutoring-client";

export function useTapSpeechProofOfWork(
  enabled: boolean,
  context: SessionPowContext,
  onInterruption?: (interruption: null) => void,
  speechApiPath: string = TAP_POW_API_PATHS.speech,
) {
  const [isTranscriptionActive, setIsTranscriptionActive] = useState(false);
  const isActiveRef = useRef(false);
  const segmentStartedAtRef = useRef<number | null>(null);
  const latestTranscriptRef = useRef("");
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const pendingEventRef = useRef<{
    event: "start" | "stop";
    segmentDurationMs?: number;
    transcriptSnapshot?: string;
    timestampMs?: number;
  } | null>(null);
  const onInterruptionRef = useRef(onInterruption);
  const contextRef = useRef(context);
  const speechApiPathRef = useRef(speechApiPath);

  useEffect(() => {
    onInterruptionRef.current = onInterruption;
  }, [onInterruption]);

  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  useEffect(() => {
    speechApiPathRef.current = speechApiPath;
  }, [speechApiPath]);

  const clearStopTimer = useCallback(() => {
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  }, []);

  const sendSpeechProofOfWork = useCallback(
    async (input: {
      event: "start" | "stop";
      segmentDurationMs?: number;
      transcriptSnapshot?: string;
      timestampMs?: number;
    }) => {
      const activeContext = contextRef.current;
      const sessionKey = activeContext.tapSessionId || activeContext.sessionId;
      if (!enabled || !sessionKey) return;
      if (inFlightRef.current) {
        // Queue the latest pending event (especially speech_stop) instead of dropping it
        pendingEventRef.current = input;
        return;
      }

      inFlightRef.current = true;
      let nextToSend: typeof input | null = input;
      try {
        while (nextToSend) {
          const current = nextToSend;
          nextToSend = null;
          const posted = await postTutoringSpeech(
            contextRef.current,
            {
              event: current.event,
              segmentDurationMs: current.segmentDurationMs,
              transcriptSnapshot: current.transcriptSnapshot,
              timestampMs: current.timestampMs ?? Date.now(),
            },
            speechApiPathRef.current,
          );
          if (!posted.ok) {
            console.warn(
              `[tap-speech-pow] Speech PoW upload failed (${posted.status}) for speech_${current.event}`,
            );
          } else {
            emitSessionPowHudEvents([
              {
                toolName: "speech-segment",
                toolAction: current.event === "start" ? "speech_start" : "speech_stop",
                metadata: {
                  event: current.event,
                  ...(typeof current.segmentDurationMs === "number"
                    ? { segment_duration_ms: current.segmentDurationMs }
                    : {}),
                },
              },
            ]);
            onInterruptionRef.current?.(null);
          }
          if (pendingEventRef.current) {
            nextToSend = pendingEventRef.current;
            pendingEventRef.current = null;
          }
        }
      } catch (err) {
        console.warn("[tap-speech-pow] Speech PoW network error:", err);
      } finally {
        inFlightRef.current = false;
      }
    },
    [enabled],
  );

  const endSpeechSegment = useCallback(
    (timestampMs = Date.now()) => {
      if (!isActiveRef.current) return;

      const startedAt = segmentStartedAtRef.current ?? timestampMs;
      const segmentDurationMs = Math.max(0, timestampMs - startedAt);
      const transcriptSnapshot = latestTranscriptRef.current;

      isActiveRef.current = false;
      segmentStartedAtRef.current = null;
      setIsTranscriptionActive(false);

      void sendSpeechProofOfWork({
        event: "stop",
        segmentDurationMs,
        transcriptSnapshot,
        timestampMs,
      });
    },
    [sendSpeechProofOfWork],
  );

  const notifySpeechResult = useCallback(
    (transcript: string) => {
      if (!enabled) return;

      const clean = transcript.trim();
      latestTranscriptRef.current = clean;

      if (!clean) return;

      const now = Date.now();
      clearStopTimer();

      if (!isActiveRef.current) {
        isActiveRef.current = true;
        segmentStartedAtRef.current = now;
        setIsTranscriptionActive(true);
        void sendSpeechProofOfWork({ event: "start", timestampMs: now });
      }

      stopTimerRef.current = setTimeout(() => {
        endSpeechSegment(Date.now());
      }, TAP_SPEECH_SEGMENT_GAP_MS);
    },
    [enabled, clearStopTimer, sendSpeechProofOfWork, endSpeechSegment],
  );

  const flushSpeechSegment = useCallback(() => {
    clearStopTimer();
    endSpeechSegment();
  }, [clearStopTimer, endSpeechSegment]);

  const resetSpeechTracking = useCallback(() => {
    clearStopTimer();
    isActiveRef.current = false;
    segmentStartedAtRef.current = null;
    latestTranscriptRef.current = "";
    setIsTranscriptionActive(false);
  }, [clearStopTimer]);

  useEffect(() => {
    if (!enabled) {
      resetSpeechTracking();
    }
  }, [enabled, resetSpeechTracking]);

  useEffect(() => () => clearStopTimer(), [clearStopTimer]);

  return {
    isTranscriptionActive,
    notifySpeechResult,
    flushSpeechSegment,
    resetSpeechTracking,
  };
}