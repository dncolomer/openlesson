import {
  DEFAULT_POW_MODEL_ID,
  findPowCatalogAction,
  getPowModel,
  type PowActionSpec,
  type PowModelDefinition,
  type PowModelId,
} from "@/lib/pow-models";

/** Live HUD keeps a short window of catalog-verified PoW events. Infer still owns the 200-cap proof buffer. */
export const SESSION_POW_LOG_LIMIT = 48;
export const SESSION_POW_LOG_PROMPT_CHARS = 80;

/** Hidden: ⌘D / Ctrl+D / ⌘+Ctrl+D toggles the classified PoW overlay. */
export function isSessionDeveloperModeShortcut(event: {
  key?: string;
  code?: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
}): boolean {
  if (event.repeat) return false;
  if (event.altKey || event.shiftKey) return false;
  if (!event.metaKey && !event.ctrlKey) return false;
  if (event.code === "KeyD") return true;
  return (event.key || "").toLowerCase() === "d";
}

export type SessionPowLogInputEvent = {
  toolName?: unknown;
  toolAction?: unknown;
  metadata?: unknown;
};

export type SessionPowLogEntry = {
  id: string;
  at: number;
  /** Canonical catalog action id from PowModelDefinition.actions. */
  catalogId: string;
  /** Human-readable label from PowModelDefinition.actions. */
  label: string;
  /** Concrete tool_action that fired. */
  action: string;
  /** Privacy-safe detail summary (never pasted text, never typed characters). */
  detail?: string;
};

function asMeta(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

function clipText(raw: unknown, maxChars: number): string {
  const text = String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  return text.length > maxChars ? `${text.slice(0, Math.max(0, maxChars - 1))}…` : text;
}

/**
 * Privacy-safe summary for a catalog event.
 * - `paste`: MIME types + character length + file count only (never clipboard content).
 * - `keystroke_cadence`: burst count + timing intervals only (never typed characters).
 */
export function summarizePowLogDetail(
  spec: PowActionSpec,
  action: string,
  metadata?: Record<string, unknown>,
  maxChars = SESSION_POW_LOG_PROMPT_CHARS,
): string | undefined {
  const meta = metadata ?? {};

  switch (spec.id) {
    case "canvas.paste": {
      const types = Array.isArray(meta.content_types)
        ? meta.content_types.filter((t): t is string => typeof t === "string" && t.length > 0)
        : [];
      const parts: string[] = [];
      if (types.length) parts.push(types.join(","));
      if (typeof meta.text_length === "number" && Number.isFinite(meta.text_length)) {
        parts.push(`${meta.text_length} chars`);
      }
      if (typeof meta.file_count === "number" && meta.file_count > 0) {
        parts.push(`${meta.file_count} file${meta.file_count === 1 ? "" : "s"}`);
      }
      return parts.length ? clipText(parts.join(" · "), maxChars) : undefined;
    }

    case "canvas.keystroke_cadence": {
      const count = typeof meta.count === "number" ? meta.count : null;
      const durationMs = typeof meta.duration_ms === "number" ? meta.duration_ms : null;
      const medianIki = typeof meta.median_iki_ms === "number" ? meta.median_iki_ms : null;
      const backspaces = typeof meta.backspace_count === "number" ? meta.backspace_count : 0;
      const parts: string[] = [];
      if (count != null) parts.push(`${count} keys`);
      if (durationMs != null) parts.push(`${durationMs}ms`);
      if (medianIki != null) parts.push(`med ${medianIki}ms`);
      if (backspaces > 0) parts.push(`${backspaces} del`);
      return parts.length ? clipText(parts.join(" · "), maxChars) : undefined;
    }

    case "canvas.pan": {
      const dx = typeof meta.dx === "number" ? Math.round(meta.dx) : null;
      const dy = typeof meta.dy === "number" ? Math.round(meta.dy) : null;
      if (dx != null && dy != null) {
        return `${dx >= 0 ? "+" : ""}${dx},${dy >= 0 ? "+" : ""}${dy}`;
      }
      return undefined;
    }

    case "canvas.zoom": {
      if (typeof meta.zoom === "number" && Number.isFinite(meta.zoom)) {
        return `${meta.zoom.toFixed(2)}x`;
      }
      return undefined;
    }

    case "canvas.hover": {
      const count = typeof meta.count === "number" ? meta.count : 0;
      return count > 0 ? `${count} el${count === 1 ? "" : "s"}` : "none";
    }

    case "canvas.window_focus":
      return "focused";

    case "canvas.window_blur":
      return "blurred";

    case "canvas.visibility_change": {
      const state = typeof meta.visibility_state === "string" ? meta.visibility_state : "";
      return state || (meta.hidden === true ? "hidden" : "visible");
    }

    case "canvas.focus":
    case "canvas.next":
    case "canvas.simplify":
    case "canvas.breakdown":
    case "canvas.concepts":
    case "canvas.draw":
    case "canvas.refactor":
    case "canvas.expand_more":
    case "canvas.board_prompt":
    case "canvas.dictate": {
      const prompt = clipText(meta.prompt, maxChars);
      return prompt || undefined;
    }

    case "canvas.canvas_document": {
      const count = typeof meta.action_count === "number" ? meta.action_count : null;
      return count != null ? `mermaid @${count}` : "mermaid";
    }

    case "speech-segment": {
      const ev = typeof meta.event === "string" ? meta.event : action.replace(/^speech_/, "");
      const dur = typeof meta.segment_duration_ms === "number" ? meta.segment_duration_ms : null;
      return dur != null ? `${ev} · ${dur}ms` : ev || undefined;
    }

    case "tap-idle-heartbeat": {
      const ms = typeof meta.idle_duration_ms === "number" ? meta.idle_duration_ms : null;
      return ms != null ? `${Math.round(ms / 1000)}s idle` : undefined;
    }

    case "transcript": {
      const quality = typeof meta.session_quality === "string" ? meta.session_quality : "";
      const secs = typeof meta.duration_seconds === "number" ? meta.duration_seconds : null;
      const parts = [quality, secs != null ? `${secs}s` : ""].filter(Boolean);
      return parts.length ? parts.join(" · ") : undefined;
    }

    case "canvas.draw_rectangle":
    case "canvas.draw_diamond":
    case "canvas.draw_ellipse":
    case "canvas.draw_arrow":
    case "canvas.draw_line":
    case "canvas.draw_image":
    case "canvas.draw_frame": {
      const count = typeof meta.count === "number" ? meta.count : 1;
      const shape = action.replace(/^draw_/, "");
      return count > 1 ? `${shape} ×${count}` : shape;
    }

    default: {
      const count = typeof meta.count === "number" ? meta.count : 0;
      return count > 1 ? `×${count}` : undefined;
    }
  }
}

/**
 * Maps raw runtime PoW events onto canonical entries from the active PoW model catalog.
 * Any event not present in the model's action catalog is filtered out so the overlay
 * cannot drift or show legacy/ad-hoc action names.
 */
export function sessionPowLogEntriesFromCanvas(
  events: readonly SessionPowLogInputEvent[],
  input: { at?: number; fromId?: number; model?: PowModelDefinition; modelId?: PowModelId } = {},
): { entries: SessionPowLogEntry[]; nextId: number } {
  const at = input.at ?? Date.now();
  let nextId = input.fromId ?? 0;
  const model = input.model ?? getPowModel(input.modelId ?? DEFAULT_POW_MODEL_ID);
  const entries: SessionPowLogEntry[] = [];

  for (const event of events) {
    const rawAction = typeof event.toolAction === "string" ? event.toolAction.trim() : "";
    if (!rawAction) continue;
    const spec = findPowCatalogAction(
      { toolName: event.toolName, toolAction: rawAction },
      model,
    );
    if (!spec) continue;
    const meta = asMeta(event.metadata);
    const detail = summarizePowLogDetail(spec, rawAction, meta);
    nextId += 1;
    entries.push({
      id: String(nextId),
      at,
      catalogId: spec.id,
      label: spec.label,
      action: rawAction,
      ...(detail ? { detail } : {}),
    });
  }

  return { entries, nextId };
}

export function appendSessionPowLog(
  current: readonly SessionPowLogEntry[],
  incoming: readonly SessionPowLogEntry[],
  limit = SESSION_POW_LOG_LIMIT,
): SessionPowLogEntry[] {
  if (!incoming.length) return current.slice() as SessionPowLogEntry[];
  const next = current.concat(incoming);
  return next.length > limit ? next.slice(-limit) : next;
}

export function mergeSessionPowLogCounts(
  current: Readonly<Record<string, number>>,
  incoming: readonly Pick<SessionPowLogEntry, "catalogId">[],
): Record<string, number> {
  if (!incoming.length) return { ...current };
  const next: Record<string, number> = { ...current };
  for (const entry of incoming) {
    next[entry.catalogId] = (next[entry.catalogId] ?? 0) + 1;
  }
  return next;
}

export function formatSessionPowLogLine(
  entry: Pick<SessionPowLogEntry, "catalogId" | "action" | "detail">,
  maxDetail = SESSION_POW_LOG_PROMPT_CHARS,
): string {
  const name = entry.catalogId.trim() || entry.action.trim();
  const detail = clipText(entry.detail, maxDetail);
  if (!detail) return name;
  return `${name}  ${detail}`;
}

type SessionPowHudListener = (events: readonly SessionPowLogInputEvent[]) => void;
const hudListeners = new Set<SessionPowHudListener>();

/**
 * Publishes non-Excalidraw catalog PoW events (speech_segment, idle_heartbeat,
 * canvas_document, session_chat, session_transcript) to any mounted developer HUD
 * overlay without affecting policy inference or embeddings.
 */
export function emitSessionPowHudEvents(events: readonly SessionPowLogInputEvent[]): void {
  if (!events.length || hudListeners.size === 0) return;
  for (const listener of hudListeners) {
    listener(events);
  }
}

export function subscribeSessionPowHudEvents(listener: SessionPowHudListener): () => void {
  hudListeners.add(listener);
  return () => {
    hudListeners.delete(listener);
  };
}
