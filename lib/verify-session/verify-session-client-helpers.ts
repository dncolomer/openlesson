// Pure helpers for TAP score client UI
import {
  decideActiveAestheticPool,
  ORG_CUSTOM_AESTHETIC_PACKAGE_ID,
} from "@/lib/aesthetics";
import {
  TAP_LINK_MAX_MINUTES,
  TAP_LINK_MIN_MINUTES,
  type TapPostSessionMode,
} from "@/lib/pow-api/tap-link-config";
import { cn } from "@/lib/utils";

export type Phase = "briefing" | "live" | "saving" | "results" | "error";

export type TapInitialSession = {
  id?: string | null;
  guest_user_id?: string | null;
  assigned_user_id?: string | null;
  requested_duration_seconds?: number | null;
  post_session?: TapPostSessionMode | null;
  redirect_url?: string | null;
  workspaceTitle?: string | null;
  show_end_session?: boolean | null;
};

export interface Thought {
  id: string;
  text: string;
  timestamp: number;
  chainId: string;
}

export type TapTraceType = "system1" | "system2";
/** pause_finalize = deliberate stash; auto_stash = silence-driven stash (degrades session purity). */
export type TapSystem1Action = "crystallize" | "pause_finalize" | "auto_stash";
export type TapSystem2Action = "send" | "skip" | "select" | "deselect" | "resend" | "edit" | "remove" | "end_of_chain_of_thought";

export interface TapChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: string;
}

export const OPENING_MESSAGE_ID = "opening";
export const THINK_ALOUD_PROTOCOL_LABEL = "Verify";
export const CHAIN_GAP_MS = 2600;

/** Session length choices in minutes (every 5 from 5–60). */
export const DURATIONS: readonly number[] = Array.from(
  { length: 12 },
  (_, i) => (i + 1) * 5,
);
/** Default when no duration is pre-selected. */
export const DEFAULT_DURATION_MINUTES = 15;

export const BACKGROUND_IMAGES = [
  "/aesthetics/Greco-futurism/HHnTrgVaQAAP-_3.jpeg",
  "/aesthetics/Greco-futurism/HHnTrf2acAA1Juo.jpeg",
  "/aesthetics/Greco-futurism/HHnTrlMaAAAg_4I.jpeg",
  "/aesthetics/Greco-futurism/HHnTrjJbQAAOz7K.jpeg",
];

/**
 * TAP stills. A non-empty org custom package replaces the Greco-futurism
 * system list. Folder packages from /api/aesthetics stay on BACKGROUND_IMAGES.
 */
export function tapBackgroundPool(
  packages?: readonly { id?: string; images?: readonly string[] | null }[] | null,
): readonly string[] {
  const custom = (packages ?? []).find((pkg) => pkg.id === ORG_CUSTOM_AESTHETIC_PACKAGE_ID);
  const decision = decideActiveAestheticPool({
    customUrls: custom?.images,
    systemImages: BACKGROUND_IMAGES,
  });
  return decision.source === "custom" ? decision.images : BACKGROUND_IMAGES;
}

export function pickTapBackgroundImage(
  packages?: readonly { id?: string; images?: readonly string[] | null }[] | null,
  random: () => number = Math.random,
): string {
  const pool = tapBackgroundPool(packages);
  const index = Math.min(
    pool.length - 1,
    Math.max(0, Math.floor(random() * pool.length)),
  );
  return pool[index] ?? BACKGROUND_IMAGES[0];
}

export function getDialogueStorageKey({
  sessionId,
  privateToken,
}: {
  sessionId?: string;
  privateToken?: string;
}) {
  return [
    "uncertain-systems",
    "tap-dialogue",
    privateToken || sessionId || "session",
  ].join(":");
}

export function clearDialogueMessages(storageKey: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // ignore
  }
}

export function resolveInitialMinutes(requestedDurationSeconds: unknown): number {
  const minutes = Number(requestedDurationSeconds || DEFAULT_DURATION_MINUTES * 60) / 60;
  if (!Number.isFinite(minutes)) return DEFAULT_DURATION_MINUTES;
  if (minutes >= TAP_LINK_MIN_MINUTES && minutes <= TAP_LINK_MAX_MINUTES) {
    return Math.trunc(minutes);
  }
  return DURATIONS.includes(minutes) ? minutes : DEFAULT_DURATION_MINUTES;
}

export function normalize(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export function formatCountdown(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Remaining session seconds after time the clock was frozen.
 * An open pause (`pauseStartedAtMs`) is excluded up to `nowMs`.
 */
export function tapLiveClockRemainingSeconds(input: {
  nowMs: number;
  startedAtMs: number;
  durationSeconds: number;
  pausedMs?: number;
  pauseStartedAtMs?: number | null;
}): number {
  const pausedMs = Math.max(0, Number(input.pausedMs) || 0);
  const openPause =
    input.pauseStartedAtMs == null ? 0 : Math.max(0, input.nowMs - input.pauseStartedAtMs);
  const elapsedMs = Math.max(0, input.nowMs - input.startedAtMs - pausedMs - openPause);
  const duration = Math.max(0, Math.floor(Number(input.durationSeconds) || 0));
  return Math.max(0, duration - Math.floor(elapsedMs / 1000));
}

/**
 * Time-up still ends the session while Helios is answering (clock frozen).
 * Leaving that pause skip meant 0:00 with an in-flight ask never called endSession.
 */
export function tapLiveClockShouldEndSession(remainingSeconds: unknown): boolean {
  return Math.max(0, Math.floor(Number(remainingSeconds) || 0)) <= 0;
}

/** Open or close a freeze without double-counting a pause that is already open. */
export function advanceTapLiveClockPause(input: {
  waiting: boolean;
  nowMs: number;
  pauseStartedAtMs: number | null;
  pausedMs: number;
}): { pauseStartedAtMs: number | null; pausedMs: number } {
  const pausedMs = Math.max(0, Number(input.pausedMs) || 0);
  if (input.waiting) {
    return {
      pauseStartedAtMs: input.pauseStartedAtMs ?? input.nowMs,
      pausedMs,
    };
  }
  if (input.pauseStartedAtMs == null) {
    return { pauseStartedAtMs: null, pausedMs };
  }
  return {
    pauseStartedAtMs: null,
    pausedMs: pausedMs + Math.max(0, input.nowMs - input.pauseStartedAtMs),
  };
}

export type ThoughtButtonSize = "sm" | "md" | "lg";
export type ThoughtButtonVariant = "ghost" | "primary" | "toggleOn" | "toggleOff";

export function thoughtButtonClasses({
  size = "md",
  variant = "ghost",
  className = "",
}: {
  size?: ThoughtButtonSize;
  variant?: ThoughtButtonVariant;
  className?: string;
}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-none font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
    size === "sm" && "h-8 px-2.5 text-xs",
    size === "md" && "h-9 px-3.5 text-xs",
    size === "lg" && "h-11 px-4 text-sm",
    variant === "ghost" && "border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-600 hover:text-white",
    variant === "primary" && "border border-transparent bg-white text-black hover:bg-neutral-200",
    variant === "toggleOn" && "border border-white bg-white text-black",
    variant === "toggleOff" && "border border-neutral-800 bg-neutral-950 text-neutral-500 hover:border-neutral-600 hover:text-neutral-300",
    className,
  );
}
