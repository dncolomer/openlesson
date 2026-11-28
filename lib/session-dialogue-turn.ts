/**
 * TAP Learning dialogue: Helios-only surface (no learner speaker).
 * TAP keeps both comic avatars.
 */

import { classifyIleHeliosTrigger } from "@/lib/session-helios-trigger";

export type HeliosTurnModeLike = "idle" | "responding" | "interruption" | string;

export type IleDialogueSpeaker = "helios";

export type IleDialogueSurfaceKind = "helios" | "waiting";

export type IleDialogueTurnVisibility = {
  speaker: IleDialogueSpeaker;
  kind: IleDialogueSurfaceKind;
  showHeliosAvatar: boolean;
  showLearnerAvatar: false;
};

/** TAP comic circles (Tailwind). TAP Learning no longer mounts a Helios mark. */
export const TAP_DIALOGUE_AVATAR_SIZE_CLASS = "h-28 w-28";
export const ILE_DIALOGUE_AVATAR_SIZE_CLASS = "h-10 w-10";

/** Waiting copy — no named character (unsys is the product mark, not a thinker). */
export const ILE_HELIOS_THINKING_LINES = [
  "Thinking…",
  "Working through this…",
  "One moment…",
] as const;

export const ILE_HELIOS_THINKING_ROTATE_MS = 2200;

export function isIleHeliosWaitingTurn(input: {
  isSending?: boolean;
  heliosTurnMode?: HeliosTurnModeLike | null;
}): boolean {
  if (Boolean(input.isSending)) return true;
  if (input.heliosTurnMode === "interruption") {
    return classifyIleHeliosTrigger({ kind: "interruption" }).showOnDialogue;
  }
  return false;
}

/** @deprecated Use isIleHeliosWaitingTurn — TAP Learning no longer treats Helios as a second speaker. */
export function isIleHeliosActiveTurn(input: {
  isSending?: boolean;
  heliosTurnMode?: HeliosTurnModeLike | null;
}): boolean {
  return isIleHeliosWaitingTurn(input);
}

/** TAP Learning surface is always Helios-only. Waiting = after submit, before reply. */
export function resolveIleDialogueTurn(input: {
  isSending?: boolean;
  heliosTurnMode?: HeliosTurnModeLike | null;
}): IleDialogueTurnVisibility {
  const waiting = isIleHeliosWaitingTurn(input);
  return {
    speaker: "helios",
    kind: waiting ? "waiting" : "helios",
    showHeliosAvatar: false,
    showLearnerAvatar: false,
  };
}

export function ileHeliosThinkingLine(index: number): string {
  const lines = ILE_HELIOS_THINKING_LINES;
  const i = ((Math.floor(Number(index) || 0) % lines.length) + lines.length) % lines.length;
  return lines[i];
}
