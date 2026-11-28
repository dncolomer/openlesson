import { DEFAULT_DURATION_MINUTES, DURATIONS } from "@/lib/verify-session/verify-session-client-helpers";

/** Countdown choices. Verification and Calibration set length at flow create/edit. */
export const FLOW_COUNTDOWN_MINUTES: readonly number[] = DURATIONS;

export function flowCountdownMinutes(value: unknown): number {
  const minutes = Math.round(Number(value));
  if ((FLOW_COUNTDOWN_MINUTES as readonly number[]).includes(minutes)) return minutes;
  return DEFAULT_DURATION_MINUTES;
}
