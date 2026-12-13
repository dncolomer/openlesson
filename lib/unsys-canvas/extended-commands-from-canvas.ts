/**
 * Host adapter for unsys-canvas Extended Commands.
 *
 * Prefer package exports (`commandsConfig`, `commandBridge`, presence,
 * FieldSpec/CommandDef) when `unsys-canvas` ships them. Until then this
 * module holds spec-identical types and a temporary panel marked as
 * coming from the canvas package — not an OpenLesson product UI.
 */

import type { UnsysCanvasProps } from "unsys-canvas";
import type { ProblemCommandsConfig } from "@/lib/unsys-canvas/extended-commands-schema";
import type { CommandInvokeRequest, CommandInvokeResponse } from "@/lib/extended-commands/types";
import { COMMAND_INVOKE_PATH } from "@/lib/extended-commands/types";

export type {
  ChoiceOption,
  CommandDef,
  CommandHandler,
  CommandLimits,
  CommandOutputRenderer,
  CommandOutputSpec,
  FieldSpec,
  ProblemCommandsConfig,
} from "@/lib/unsys-canvas/extended-commands-schema";

export {
  COMMAND_FIELD_TYPES,
  COMMAND_HANDLERS,
  COMMAND_NAME_PATTERN,
  COMMAND_OUTPUT_RENDERERS,
  COMMAND_PRIVACY_SENTENCE,
  COMMAND_VISIBLE_TO,
} from "@/lib/unsys-canvas/extended-commands-schema";

export type CanvasCommandBridge = {
  invoke: (request: CommandInvokeRequest) => Promise<CommandInvokeResponse>;
};

export type CanvasPresencePassThrough = {
  upsert?: (actor: {
    actorId: string;
    label?: string;
    kind?: string;
    color?: string;
    x?: number;
    y?: number;
  }) => void;
  travelTo?: (actorId: string, target: string) => void;
};

/** Extra UnsysCanvas props the package is adding; forwarded until types land. */
export type UnsysCanvasExtendedHostProps = UnsysCanvasProps & {
  commandsConfig?: ProblemCommandsConfig | null;
  commandBridge?: CanvasCommandBridge | null;
  presence?: CanvasPresencePassThrough | null;
};

export function packageExportsExtendedCommands(): boolean {
  try {
    const mod = require("unsys-canvas") as Record<string, unknown>;
    return (
      typeof mod.parseProblemCommands === "function" ||
      typeof mod.ExtendedCommandsPanel === "function" ||
      typeof mod.CanvasExtendedCommands === "function"
    );
  } catch {
    return false;
  }
}

export function createHostCommandBridge(input: {
  sessionId?: string | null;
  privateToken?: string | null;
  preview?: boolean;
  commandsConfig?: ProblemCommandsConfig | null;
}): CanvasCommandBridge {
  return {
    async invoke(request) {
      const response = await fetch(COMMAND_INVOKE_PATH, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...request,
          session_id: input.sessionId,
          private_token: input.privateToken,
          preview: input.preview === true,
          commands_config: input.preview ? input.commandsConfig : undefined,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as CommandInvokeResponse & {
        error?: { message?: string };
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
    },
  };
}

export function sidePanelRunTarget(commandName: string): string {
  return `sidepanel.${String(commandName || "").trim()}.run`;
}
