import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_FLOW_ENFORCED_CHANNELS,
  parseFlowEnforcedChannels,
} from "@/lib/flow-channels";
import {
  anySensorChannelEnforced,
  emptyFlowChannelLive,
  enforcedSensorChannelsMissing,
  flowEnforcedChannelsKey,
  mediaStreamLive,
  museSamplesLive,
  sessionPurityArmed,
  shouldPenalizeEnforcedChannelIdle,
} from "@/lib/protocols/flow-channel-purity";
import { TAP_SILENCE_AUTO_STASH_MS } from "@/lib/verify-session/verify-session-purity";

const root = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

describe("enforced channel purity", () => {
  it("arms purity when any channel is on, and lists missing sensor streams", () => {
    expect(sessionPurityArmed(DEFAULT_FLOW_ENFORCED_CHANNELS)).toBe(false);
    expect(flowEnforcedChannelsKey(DEFAULT_FLOW_ENFORCED_CHANNELS)).toBe("");
    expect(anySensorChannelEnforced(DEFAULT_FLOW_ENFORCED_CHANNELS)).toBe(false);
    const audioOn = parseFlowEnforcedChannels({ audio: true });
    expect(sessionPurityArmed(audioOn)).toBe(true);
    expect(flowEnforcedChannelsKey(audioOn)).toBe("a");
    const museOn = parseFlowEnforcedChannels({ audio: false, muse: true });
    expect(sessionPurityArmed(museOn)).toBe(true);
    expect(anySensorChannelEnforced(museOn)).toBe(true);
    expect(enforcedSensorChannelsMissing(museOn, emptyFlowChannelLive())).toEqual(["muse"]);
    expect(
      enforcedSensorChannelsMissing(museOn, { muse: true, video: false, screenshots: false }),
    ).toEqual([]);
    const all = parseFlowEnforcedChannels({
      audio: false,
      muse: true,
      video: true,
      screenshots: true,
    });
    expect(
      enforcedSensorChannelsMissing(all, { muse: false, video: true, screenshots: false }),
    ).toEqual(["muse", "screenshots"]);
  });

  it("penalizes idle sensors on the same 5s threshold as think-aloud silence", () => {
    expect(shouldPenalizeEnforcedChannelIdle(4_999, 1)).toBe(false);
    expect(shouldPenalizeEnforcedChannelIdle(TAP_SILENCE_AUTO_STASH_MS, 1)).toBe(true);
    expect(shouldPenalizeEnforcedChannelIdle(TAP_SILENCE_AUTO_STASH_MS, 0)).toBe(false);
    expect(museSamplesLive({ lastSampleAtMs: null })).toBe(false);
    expect(museSamplesLive({ lastSampleAtMs: 1_000, nowMs: 1_000 + TAP_SILENCE_AUTO_STASH_MS - 1 })).toBe(
      true,
    );
    expect(museSamplesLive({ lastSampleAtMs: 1_000, nowMs: 1_000 + TAP_SILENCE_AUTO_STASH_MS })).toBe(
      false,
    );
    expect(mediaStreamLive(null)).toBe(false);
  });

  it("wires sensor idle into Verify", () => {
    const tap = read("components/VerifySessionClient.tsx");
    const signals = read("components/session-view/session-signals.tsx");
    expect(tap).toContain("sessionPurityArmed(enforcedChannelsRef.current)");
    expect(tap).toContain("enforcedSensorChannelsMissing");
    expect(signals).toContain("channels.muse");
    expect(signals).toContain("channels.video");
    expect(signals).toContain("channels.screenshots");
    expect(tap).toContain("enforcedChannelsRef.current");
    expect(tap).toContain("enforcedChannelsKey");
    expect(tap).toContain("onDictateActive={setDictateActive}");
    expect(tap).toContain("enforcedChannels.audio || dictateActive");
    expect(read("components/VerificationFlowRunner.tsx")).toContain(
      "enforcedChannels={enforcedChannels}",
    );
    expect(existsSync(join(__dirname, "../../components/product-flow/flow-channels-fields.tsx"))).toBe(
      false,
    );
  });
});
