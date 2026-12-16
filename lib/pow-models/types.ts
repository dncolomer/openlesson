/**
 * Centralized, versioned Proof-of-Work (PoW) Model abstraction.
 *
 * A PoW Model defines the exact typed action catalog captured for a given
 * learner interface (for example, `digital-canvas@1`, and future models such
 * as `code-editor@1`, `document@1`, or `chat@1`). Every stored PoW event and
 * session stamps its `pow_model` id so versions can evolve cleanly.
 */

export type PowInterfaceKind = "digital-canvas" | "code-editor" | "document" | "chat";

export type PowModelId = `${PowInterfaceKind}@${number}`;

export type PowActionCategory =
  | "canvas-edit"
  | "canvas-viewport"
  | "canvas-ai"
  | "clipboard-history"
  | "input-cadence"
  | "attention"
  | "speech"
  | "idle"
  | "session";

export type PowDeliveryMode =
  | "gesture-end"
  | "immediate"
  | "batched"
  | "periodic"
  | "on-submit"
  | "embed-time"
  | "first-periodic-end";

export type PowPrivacyClass = "behavioral-only" | "content-included";

export type PowPayloadFieldSpec = {
  readonly name: string;
  readonly type: string;
  readonly description: string;
};

export type PowActionSpec = {
  /** Canonical event identifier within the model. */
  readonly id: string;
  /** Stored `proof_of_work.tool_name` value. */
  readonly toolName: string;
  /** Stored `proof_of_work.tool_action` value. */
  readonly toolAction: string;
  readonly category: PowActionCategory;
  readonly label: string;
  /** Plain-language description of what user action triggers this event. */
  readonly trigger: string;
  readonly payloadFields: readonly PowPayloadFieldSpec[];
  readonly delivery: PowDeliveryMode;
  /** Plain-language sampling, debounce, or batching behavior. */
  readonly samplingNote: string;
  readonly persistence: "proof_of_work" | "proof_of_work_optional";
  readonly privacyClass: PowPrivacyClass;
  readonly privacyNote: string;
};

export type PowNotCapturedItem = {
  readonly label: string;
  readonly detail: string;
};

export type PowBatchingPolicy = {
  readonly flushIntervalMs: number;
  readonly maxEventsPerBatch: number;
  readonly batchedToolAction: string;
  readonly batchedActions: readonly string[];
};

export type PowModelDefinition = {
  readonly id: PowModelId;
  readonly interfaceKind: PowInterfaceKind;
  readonly name: string;
  readonly version: number;
  readonly summary: string;
  readonly batching: PowBatchingPolicy;
  readonly actions: readonly PowActionSpec[];
  readonly notCaptured: readonly PowNotCapturedItem[];
};
