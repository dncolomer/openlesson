"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { SessionDataCard } from "@/components/session-view/session-data-card";
import { type FlowEnforcedChannels } from "@/lib/flow-channels";

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => {
    track.onended = null;
    track.stop();
  });
}

async function openMic(): Promise<MediaStream | null> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        sampleRate: 48000,
      },
      video: false,
    });
  } catch {
    return null;
  }
}

/**
 * Data card for Prepare, Drill, conversational TAP, Verify, and Calibration.
 * Audio auto-starts when the flow requires think-aloud.
 */
export function TapSessionSignals({
  captureAudio = false,
  enforcedChannels,
}: {
  captureAudio?: boolean;
  enforcedChannels?: FlowEnforcedChannels;
}) {
  const channels = enforcedChannels ?? { audio: captureAudio };
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [audioNote, setAudioNote] = useState<string | null>(null);
  const audioRef = useRef<MediaStream | null>(null);
  const wantAudio = captureAudio || channels.audio;

  useEffect(() => {
    const audio = audioRef;
    return () => {
      stopStream(audio.current);
    };
  }, []);

  const replace = (
    ref: MutableRefObject<MediaStream | null>,
    setStream: (stream: MediaStream | null) => void,
    next: MediaStream | null,
  ) => {
    stopStream(ref.current);
    ref.current = next;
    setStream(next);
  };

  useEffect(() => {
    if (!wantAudio) return;
    let cancelled = false;
    void openMic().then((next) => {
      if (cancelled || !next || audioRef.current) {
        stopStream(next);
        return;
      }
      setAudioNote(null);
      audioRef.current = next;
      setAudioStream(next);
    });
    return () => {
      cancelled = true;
    };
  }, [wantAudio]);

  return (
    <div data-ile-tools-widget data-session-sidebar-signals className="h-full w-full min-w-0">
      <SessionDataCard
        audioEnabled={audioStream != null}
        audioNote={audioNote}
        audioStream={audioStream}
        onEnableAudio={() => {
          void openMic().then((next) => {
            if (!next) {
              setAudioNote("Microphone unavailable.");
              return;
            }
            setAudioNote(null);
            replace(audioRef, setAudioStream, next);
          });
        }}
        onDisableAudio={
          channels.audio
            ? undefined
            : () => {
                setAudioNote(null);
                replace(audioRef, setAudioStream, null);
              }
        }
      />
    </div>
  );
}
