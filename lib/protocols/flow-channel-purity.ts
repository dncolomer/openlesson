/**
 * Enforced-channel session purity: audio silence uses the same 5s / 3-strike
 * protocol as think-aloud. Sensor channels are gone; only audio can arm purity.
 */

import type { FlowEnforcedChannels } from "@/lib/flow-channels";

export function sessionPurityArmed(channels: FlowEnforcedChannels): boolean {
  return channels.audio;
}

export function flowEnforcedChannelsKey(channels: FlowEnforcedChannels): string {
  return channels.audio ? "a" : "";
}
