import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_FLOW_ENFORCED_CHANNELS,
  parseFlowEnforcedChannels,
} from "@/lib/flow-channels";
import {
  flowEnforcedChannelsKey,
  sessionPurityArmed,
} from "@/lib/protocols/flow-channel-purity";

const root = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

describe("enforced channel purity", () => {
  it("arms purity only when audio is on", () => {
    expect(sessionPurityArmed(DEFAULT_FLOW_ENFORCED_CHANNELS)).toBe(false);
    expect(flowEnforcedChannelsKey(DEFAULT_FLOW_ENFORCED_CHANNELS)).toBe("");
    const audioOn = parseFlowEnforcedChannels({ audio: true });
    expect(sessionPurityArmed(audioOn)).toBe(true);
    expect(flowEnforcedChannelsKey(audioOn)).toBe("a");
    const leftover = parseFlowEnforcedChannels({ audio: false, unused: true });
    expect(sessionPurityArmed(leftover)).toBe(false);
    expect(leftover).toEqual({ audio: false });
  });

  it("wires audio silence into Verify and does not capture extra streams", () => {
    const tap = read("components/VerifySessionClient.tsx");
    const signals = read("components/session-view/session-signals.tsx");
    expect(tap).toContain("sessionPurityArmed(enforcedChannelsRef.current)");
    expect(tap).not.toContain("enforcedSensorChannelsMissing");
    expect(signals).toContain("getUserMedia");
    expect(signals).not.toContain("getDisplay" + "Media");
    expect(tap).toContain("enforcedChannelsRef.current");
    expect(tap).toContain("enforcedChannelsKey");
    expect(tap).toContain("onDictateActive={setDictateActive}");
    expect(tap).toContain("dictateActive");
    expect(tap).not.toContain("enforcedChannels.audio || dictateActive");
    expect(read("components/VerificationFlowRunner.tsx")).toContain(
      "enforcedChannels={enforcedChannels}",
    );
    expect(existsSync(join(__dirname, "../../components/product-flow/flow-channels-fields.tsx"))).toBe(
      false,
    );
  });
});
