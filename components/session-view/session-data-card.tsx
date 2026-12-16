"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export const SESSION_DATA_TABS = ["audio"] as const;

export type SessionDataTab = (typeof SESSION_DATA_TABS)[number];

const TAB_META: Record<SessionDataTab, { index: string; label: string }> = {
  audio: { index: "01", label: "Audio" },
};

/** Room left under the peak readout. The transcript overlay is retired. */
const AUDIO_OVERLAY_PX = 12;

function ConsoleGrid() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
        backgroundSize: "18px 18px",
      }}
    />
  );
}

function Scanlines() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[12]"
      style={{
        backgroundImage:
          "repeating-linear-gradient(to bottom, transparent 0, transparent 2px, rgba(255,255,255,0.045) 3px)",
      }}
    />
  );
}

function CornerBrackets() {
  const arm = "pointer-events-none absolute z-[14] h-2.5 w-2.5 border-white/80";
  return (
    <>
      <span aria-hidden className={`${arm} left-1.5 top-1.5 border-l border-t`} />
      <span aria-hidden className={`${arm} right-1.5 top-1.5 border-r border-t`} />
      <span aria-hidden className={`${arm} bottom-1.5 left-1.5 border-b border-l`} />
      <span aria-hidden className={`${arm} bottom-1.5 right-1.5 border-b border-r`} />
    </>
  );
}

function Standby({
  tab,
  note,
  onEnable,
}: {
  tab: SessionDataTab;
  note?: string | null;
  onEnable?: () => void;
}) {
  return (
    <div
      data-session-data-standby={tab}
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black"
    >
      <ConsoleGrid />
      <p className="relative font-mono text-[9px] uppercase tracking-[0.32em] text-neutral-500">
        {TAB_META[tab].index} / {TAB_META[tab].label} / standby
      </p>
      {note ? (
        <p className="relative max-w-[14rem] px-3 text-center font-mono text-[10px] leading-snug text-neutral-300">
          {note}
        </p>
      ) : null}
      <button
        type="button"
        data-session-data-enable={tab}
        onClick={onEnable}
        className="relative rounded-none border border-white/80 bg-black px-3 py-1 font-mono text-[10px] uppercase tracking-[0.28em] text-white hover:bg-white hover:text-black"
      >
        Enable
      </button>
    </div>
  );
}

function StopControl({
  tab,
  label = "Stop",
  onDisable,
}: {
  tab: SessionDataTab;
  label?: string;
  onDisable?: () => void;
}) {
  if (!onDisable) return null;
  return (
    <button
      type="button"
      data-session-data-stop={tab}
      onClick={onDisable}
      className="absolute right-1.5 top-1.5 z-[16] rounded-none border border-white/50 bg-black/85 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-white hover:bg-white hover:text-black"
    >
      {label}
    </button>
  );
}

function AudioScope({
  stream,
  active,
  reserveBottom = AUDIO_OVERLAY_PX,
}: {
  stream: MediaStream | null;
  active: boolean;
  /** Pixels kept clear at the bottom for the peak readout. */
  reserveBottom?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef(stream);
  streamRef.current = stream;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let animation = 0;
    let audioContext: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let bins = new Uint8Array(0);
    const live = streamRef.current;
    if (live) {
      try {
        audioContext = new AudioContext();
        void audioContext.resume();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        audioContext.createMediaStreamSource(live).connect(analyser);
        bins = new Uint8Array(analyser.frequencyBinCount);
      } catch {
        analyser = null;
      }
    }

    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const width = rect.width;
      const height = rect.height;
      const plot = Math.max(24, height - reserveBottom);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1;
      for (let row = 1; row <= 3; row += 1) {
        const y = (plot / 4) * row;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.moveTo(0, plot - 0.5);
      ctx.lineTo(width, plot - 0.5);
      ctx.stroke();

      const bars = 36;
      const gap = 2;
      const barWidth = Math.max(1, width / bars - gap);
      if (analyser) {
        analyser.getByteFrequencyData(bins);
        let peak = 0;
        for (let i = 0; i < bars; i += 1) {
          const magnitude = bins[i * 3] ?? 0;
          peak = Math.max(peak, magnitude);
          const barHeight = Math.max(1, (magnitude / 255) * (plot - 8));
          const x = i * (barWidth + gap) + 1;
          ctx.fillStyle = "rgba(255,255,255,0.38)";
          ctx.fillRect(x, plot - barHeight, barWidth, barHeight);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x, plot - barHeight, barWidth, 1.5);
        }
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = "9px ui-monospace, monospace";
        ctx.fillText(String(peak).padStart(3, "0"), Math.max(52, width - 78), 14);
      } else {
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.moveTo(0, plot * 0.55);
        ctx.lineTo(width, plot * 0.55);
        ctx.stroke();
      }
      animation = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(animation);
      void audioContext?.close();
    };
  }, [active, reserveBottom, stream]);

  return (
    <canvas
      ref={canvasRef}
      data-session-data-audio
      className="absolute inset-0 h-full w-full"
    />
  );
}

/** The Data-card audio scope, without the tab frame. Bars follow `stream`. */
export function SessionAudioMonitor({ stream }: { stream: MediaStream | null }) {
  return (
    <div
      data-session-audio-monitor
      className="relative h-40 w-full overflow-hidden border border-white/35 bg-black"
    >
      <AudioScope stream={stream} active reserveBottom={12} />
      <p className="pointer-events-none absolute left-3 top-1.5 z-[5] font-mono text-[8px] uppercase tracking-[0.28em] text-white/70">
        MIC-01
      </p>
      <Scanlines />
      <CornerBrackets />
    </div>
  );
}

/**
 * One full-width console for the sidebar Data block.
 * Audio only. Disabled shows Enable. Live fills the card.
 */
export function SessionDataCard({
  audioEnabled,
  onEnableAudio,
  onDisableAudio,
  audioNote = null,
  audioStream = null,
  audioDisableLabel = "Stop",
}: {
  audioEnabled: boolean;
  onEnableAudio?: () => void;
  onDisableAudio?: () => void;
  audioNote?: string | null;
  audioStream?: MediaStream | null;
  /** Learn mutes the session mic. Other modes stop the stream they opened. */
  audioDisableLabel?: string;
}) {
  const [active] = useState<SessionDataTab>("audio");

  let panel: ReactNode = (
    <Standby tab="audio" note={audioNote} onEnable={onEnableAudio} />
  );
  if (audioEnabled) {
    panel = (
      <>
        <AudioScope stream={audioStream} active />
        <p className="pointer-events-none absolute left-5 top-1.5 z-[5] font-mono text-[8px] uppercase tracking-[0.28em] text-white/70">
          MIC-01
        </p>
        <StopControl tab="audio" label={audioDisableLabel} onDisable={onDisableAudio} />
      </>
    );
  }

  return (
    <div
      data-session-data-card
      data-session-data-active={active}
      className="absolute inset-0 flex min-h-0 flex-col overflow-hidden bg-black text-white"
    >
      <div
        role="tablist"
        data-session-data-tabs
        className="relative z-[70] flex shrink-0 border-b border-white/25 bg-black"
      >
        {SESSION_DATA_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            data-session-data-tab={tab}
            aria-selected
            className="flex min-w-0 flex-1 items-center justify-center gap-1 rounded-none bg-white px-1 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-black"
          >
            {TAB_META[tab].label}
          </button>
        ))}
      </div>
      <div className="relative z-0 min-h-0 flex-1">
        {panel}
        {audioEnabled ? <Scanlines /> : null}
        {audioEnabled ? <CornerBrackets /> : null}
      </div>
    </div>
  );
}
