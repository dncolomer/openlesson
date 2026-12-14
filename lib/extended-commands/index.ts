/** Client-safe command schema helpers. Server invoke/trace live in sibling modules. */

export * from "@/lib/extended-commands/types";
export {
  CommandConfigError,
  commandsVisibleToLearner,
  findCommandDef,
  labeledCommandInputs,
  nextProblemCommands,
  parseCommandDef,
  parseCommandInvokeRequest,
  parseCommandTraceRecord,
  parseCommandTraceStore,
  parseFieldSpec,
  parseProblemCommandsConfig,
  serializeProblemCommandsConfig,
  validateCommandInputs,
} from "@/lib/extended-commands/parse";
export { sameOriginFetchSiteAllowed } from "@/lib/extended-commands/csrf";
export { CANTILEVER_COMMANDS_FIXTURE } from "@/lib/extended-commands/cantilever-fixture";
export {
  commandCohortTable,
  commandReviewCsv,
  commandReviewRows,
} from "@/lib/extended-commands/review";
