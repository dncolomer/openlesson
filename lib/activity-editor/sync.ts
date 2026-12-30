export const ACTIVITY_EDITOR_MESSAGE_TYPE = "us-activity-editor";
export const ACTIVITY_EDITOR_POLL_MS = 1500;
export const ACTIVITY_EDITOR_AUTOSAVE_MS = 500;

export type ActivityEditorSyncEvent =
  | "updated"
  | "saved-board"
  | "saved-reference"
  | "discarded";

export type ActivityEditorSyncMessage = {
  type: typeof ACTIVITY_EDITOR_MESSAGE_TYPE;
  draftToken: string;
  revision: number;
  event: ActivityEditorSyncEvent;
};

export function activityEditorChannelName(draftToken: string): string {
  return `${ACTIVITY_EDITOR_MESSAGE_TYPE}:${String(draftToken || "").trim()}`;
}

export function parseActivityEditorSyncMessage(
  data: unknown,
  draftToken: string,
): ActivityEditorSyncMessage | null {
  if (!data || typeof data !== "object") return null;
  const parsed = data as ActivityEditorSyncMessage;
  if (parsed.type !== ACTIVITY_EDITOR_MESSAGE_TYPE) return null;
  if (String(parsed.draftToken || "") !== String(draftToken || "").trim()) return null;
  if (!Number.isFinite(parsed.revision)) return null;
  if (
    parsed.event !== "updated" &&
    parsed.event !== "saved-board" &&
    parsed.event !== "saved-reference" &&
    parsed.event !== "discarded"
  ) {
    return null;
  }
  return parsed;
}

export function activityEditorSyncMessage(input: {
  draftToken: string;
  revision: number;
  event?: ActivityEditorSyncEvent;
}): ActivityEditorSyncMessage {
  return {
    type: ACTIVITY_EDITOR_MESSAGE_TYPE,
    draftToken: String(input.draftToken || "").trim(),
    revision: Math.max(0, Math.round(Number(input.revision) || 0)),
    event: input.event || "updated",
  };
}

export function publishActivityEditorSync(message: ActivityEditorSyncMessage): void {
  if (typeof window === "undefined") return;
  try {
    const channel = new BroadcastChannel(activityEditorChannelName(message.draftToken));
    channel.postMessage(message);
    channel.close();
  } catch {
    // BroadcastChannel is optional; poll covers this.
  }
  if (window.opener && window.opener !== window) {
    try {
      window.opener.postMessage(message, window.location.origin);
    } catch {
      // opener may already be gone
    }
  }
}
