/**
 * Host adapter: persist/invoke stay here; FieldSpec UI lives in unsys-canvas.
 */

import type {
  ProblemCommandsConfig,
  UnsysCanvasCommandBridge,
  UnsysCanvasCommandBridgeResult,
  UnsysCanvasHandle,
} from "@/lib/extended-commands/types";
import { COMMAND_INVOKE_PATH } from "@/lib/extended-commands/types";

export function hostCanvasPresence(handle: UnsysCanvasHandle | null | undefined) {
  const presence = handle?.presence;
  return {
    upsert: presence?.upsert.bind(presence),
    travelTo: presence?.travelTo.bind(presence),
  };
}

export function createHostCommandBridge(input: {
  sessionId?: string | null;
  privateToken?: string | null;
  preview?: boolean;
  commandsConfig?: ProblemCommandsConfig | null;
}): UnsysCanvasCommandBridge {
  return async (request) => {
    const response = await fetch(COMMAND_INVOKE_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        command: request.command,
        invocation_id: request.invocation_id,
        board_id: request.board_id,
        actor: request.actor,
        inputs: request.inputs,
        client_time: request.client_time || new Date().toISOString(),
        session_id: input.sessionId,
        private_token: input.privateToken,
        preview: input.preview === true,
        commands_config: input.preview ? input.commandsConfig : undefined,
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as UnsysCanvasCommandBridgeResult & {
      error?: { message?: string };
      trace_seq?: number;
    };
    if (!response.ok && !payload.status) {
      return {
        invocation_id: request.invocation_id,
        status: "handler_error",
        output: { error: payload.error?.message || "Command invoke failed" },
        trace_seq: 0,
      };
    }
    return payload;
  };
}

export function sidePanelRunTarget(commandName: string): string {
  return `sidepanel.${String(commandName || "").trim()}.run`;
}
