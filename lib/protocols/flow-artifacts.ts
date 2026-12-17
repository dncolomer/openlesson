/**
 * Leftover artifact helpers. Protocol Challenge file upload is gone.
 * Stored verify_flows.artifacts JSON is ignored at runtime.
 */

export type FlowArtifact = {
  name: string;
  mimeType?: string;
  fileId: string;
};

export type PublicFlowArtifact = {
  name: string;
  file_id: string;
  mime_type?: string;
};

export function parseFlowArtifacts(_raw?: unknown): FlowArtifact[] {
  return [];
}

export function presentPublicFlowArtifacts(
  _artifacts?: readonly FlowArtifact[] | null,
): PublicFlowArtifact[] {
  return [];
}

export function flowArtifactFileIds(
  _artifacts?: readonly FlowArtifact[] | null,
): string[] {
  return [];
}

export function serializeFlowArtifacts(
  _artifacts?: readonly FlowArtifact[] | null,
): FlowArtifact[] {
  return [];
}

export function flowProblemFromUnknown(input: {
  problem?: unknown;
  topic?: unknown;
  goal?: unknown;
}): string {
  return (
    String(input.problem ?? "").trim() ||
    String(input.topic ?? "").trim() ||
    String(input.goal ?? "").trim()
  );
}

/** Public runners still read a question pool; authoring stores one Problem. */
export function flowProblemQuestionPool(problem: string): { id: string; text: string }[] {
  const text = String(problem || "").trim();
  if (!text) return [];
  return [{ id: "q-1", text }];
}
