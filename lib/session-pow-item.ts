import type { ToolAction, ToolName } from "@/lib/domain/types";

export const ILE_EVIDENCE_THRESHOLDS = {
  transcriptMinChars: 12,
  canvasMinChars: 100,
  toolEventMinCount: 1,
} as const;

export interface IleBufferedToolEvent {
  toolName: ToolName;
  action: ToolAction;
  timestampMs: number;
  metadata: Record<string, unknown>;
}

export type IleProofOfWorkUploadKind = "tool";

export interface IleProofOfWorkUploadItem {
  kind: IleProofOfWorkUploadKind;
  mimeType: string;
  fileName: string;
  /** UTF-8 JSON/text payload. */
  payload: string;
  timestampMs: number;
  toolName?: string;
  toolAction?: string;
  metadata?: Record<string, unknown>;
  sampleCount?: number | null;
}

export function hashIlePowContent(value: string): string {
  let hash = value.length;
  if (value.length <= 4096) {
    for (let i = 0; i < value.length; i++) {
      hash = (hash * 31 + value.charCodeAt(i)) | 0;
    }
    return String(hash);
  }
  const step = Math.max(1, Math.floor(value.length / 2048));
  for (let i = 0; i < value.length; i += step) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return String(hash);
}

export function textToBase64(text: string): string {
  if (typeof window !== "undefined" && typeof window.btoa === "function") {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return window.btoa(binary);
  }
  return Buffer.from(text, "utf8").toString("base64");
}
