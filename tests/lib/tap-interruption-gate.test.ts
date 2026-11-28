import { describe, expect, it } from "vitest";
import {
  isFormingThought,
  isSilenceOriginatedInterruption,
  shouldSendIdleProofOfWork,
  shouldSkipSilenceInterruptionWhileFormingThought,
} from "@/lib/verify-session/verify-session-idle-gate";

describe("tap-interruption-gate pure helpers", () => {
  it("treats idle and speech as silence origins; other is not", () => {
    expect(isSilenceOriginatedInterruption("idle")).toBe(true);
    expect(isSilenceOriginatedInterruption("speech")).toBe(true);
    expect(isSilenceOriginatedInterruption("other")).toBe(false);
  });

  it("detects forming thought from pending text or active transcription", () => {
    expect(isFormingThought({ hasPendingTranscription: true, isTranscriptionActive: false })).toBe(true);
    expect(isFormingThought({ hasPendingTranscription: false, isTranscriptionActive: true })).toBe(true);
    expect(isFormingThought({ hasPendingTranscription: false, isTranscriptionActive: false })).toBe(false);
    expect(
      shouldSendIdleProofOfWork({ hasPendingTranscription: true, isTranscriptionActive: false }),
    ).toBe(false);
    expect(
      shouldSendIdleProofOfWork({ hasPendingTranscription: false, isTranscriptionActive: false }),
    ).toBe(true);
    expect(
      shouldSkipSilenceInterruptionWhileFormingThought({
        origin: "idle",
        hasPendingTranscription: true,
        isTranscriptionActive: false,
      }),
    ).toBe(true);
  });
});
