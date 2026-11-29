import {
  applyProtocolStylePreset,
  parseProtocolStylePresetId,
  type ProtocolStylePresetId,
} from "@/lib/organization/protocol-style-presets";
import { ProtocolSettingsError } from "@/lib/organization/protocol-settings";
import {
  EMPTY_SESSION_SIDEBAR_STYLE,
  isSessionSidebarColor,
  parseSessionCanvasStyle,
  parseSessionSidebarStyle,
  type SessionCanvasStyle,
  type SessionSidebarStyle,
  type SessionSidebarStyleTokens,
} from "@/lib/session-sidebar-style";

const TOP_LEVEL_KEYS = new Set([
  "name",
  "style",
  "preset",
  "is_default",
  "isDefault",
  "organization_id",
  "organizationId",
  "expires_in_hours",
  "expiresInHours",
]);

const STYLE_KEYS = new Set(["tokens", "canvas", "background_image", "backgroundImage"]);

const TOKEN_KEYS = new Set<keyof SessionSidebarStyleTokens>([
  "background",
  "panel",
  "border",
  "text",
  "muted",
  "accent",
  "overlay",
]);

const CANVAS_KEYS = new Set([
  "background",
  "stroke",
  "zen_mode",
  "zenMode",
  "zenModeEnabled",
  "zen",
  "grid_mode",
  "gridMode",
  "gridModeEnabled",
  "grid",
]);

const BANNED_KEYS = new Set(["prompt", "generated_at", "generatedAt"]);

export const PROTOCOL_SETTING_STYLE_FIELD_MAP = [
  { field: "style.tokens.background", paints: "Rail fill (topic card, Commands, Help, Data console)" },
  { field: "style.tokens.panel", paints: "Inner panels on that rail" },
  { field: "style.tokens.border", paints: "Hairline" },
  { field: "style.tokens.text", paints: "Labels" },
  { field: "style.tokens.muted", paints: "Secondary / unselected tabs" },
  { field: "style.tokens.accent", paints: "Selected tabs, Exit/End" },
  { field: "style.tokens.overlay", paints: "Tint over the topic-card still" },
  { field: "style.canvas.background", paints: "Board fill the learner sees" },
  { field: "style.canvas.stroke", paints: "Default ink" },
  { field: "style.canvas.zen_mode", paints: "Hide Excalidraw chrome on open" },
  { field: "style.canvas.grid_mode", paints: "Grid on open" },
  { field: "style.background_image", paints: "Topic-card still URL (upload or https)" },
] as const;

function firstUnknownKey(record: Record<string, unknown>, allowed: Set<string>): string | null {
  for (const key of Object.keys(record)) {
    if (BANNED_KEYS.has(key)) return key;
    if (!allowed.has(key)) return key;
  }
  return null;
}

function rejectBanned(record: Record<string, unknown>, path: string): void {
  for (const key of Object.keys(record)) {
    if (BANNED_KEYS.has(key)) {
      throw new ProtocolSettingsError(
        400,
        `${path}${key} is not accepted. Send paintable parts (tokens, canvas, background_image), not a prompt.`,
      );
    }
  }
}

export type ProtocolSettingsWriteInput = {
  name?: string;
  style?: SessionSidebarStyle;
  preset?: ProtocolStylePresetId;
  isDefault?: boolean;
  expiresInHours?: number;
};

export function parseExpiresInHours(raw: unknown, fallback = 24): number {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 168) {
    throw new ProtocolSettingsError(400, "expires_in_hours must be an integer between 1 and 168");
  }
  return n;
}

export function parseProtocolSettingsWriteBody(
  body: Record<string, unknown> | null | undefined,
  baseStyle: SessionSidebarStyle | null | undefined = EMPTY_SESSION_SIDEBAR_STYLE,
): ProtocolSettingsWriteInput {
  const record = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  rejectBanned(record, "");
  const unknown = firstUnknownKey(record, TOP_LEVEL_KEYS);
  if (unknown) {
    throw new ProtocolSettingsError(400, `Unknown field: ${unknown}`);
  }

  const preset = parseProtocolStylePresetId(record.preset);
  if (record.preset !== undefined && record.preset !== null && record.preset !== "" && !preset) {
    throw new ProtocolSettingsError(400, 'preset must be "dark", "light", or "high_contrast"');
  }

  let style: SessionSidebarStyle | undefined;
  if (preset || record.style !== undefined) {
    let next = parseSessionSidebarStyle(baseStyle);
    if (preset) next = applyProtocolStylePreset(next, preset);
    if (record.style !== undefined) {
      next = mergeProtocolSettingStyle(next, record.style);
    }
    style = { ...next, prompt: next.prompt, generatedAt: next.generatedAt };
  }

  const result: ProtocolSettingsWriteInput = {};
  if (record.name !== undefined) result.name = String(record.name);
  if (style) result.style = style;
  if (preset) result.preset = preset;
  if (record.is_default === true || record.isDefault === true) result.isDefault = true;
  if (record.expires_in_hours !== undefined || record.expiresInHours !== undefined) {
    result.expiresInHours = parseExpiresInHours(
      record.expires_in_hours ?? record.expiresInHours,
    );
  }
  return result;
}

export function mergeProtocolSettingStyle(
  base: SessionSidebarStyle | null | undefined,
  patch: unknown,
): SessionSidebarStyle {
  const current = parseSessionSidebarStyle(base);
  if (patch == null) return current;
  if (typeof patch !== "object" || Array.isArray(patch)) {
    throw new ProtocolSettingsError(400, "style must be an object");
  }
  const row = patch as Record<string, unknown>;
  rejectBanned(row, "style.");
  const unknown = firstUnknownKey(row, STYLE_KEYS);
  if (unknown) {
    throw new ProtocolSettingsError(400, `Unknown style field: ${unknown}`);
  }

  let tokens: SessionSidebarStyleTokens = { ...current.tokens };
  if (row.tokens !== undefined) {
    if (!row.tokens || typeof row.tokens !== "object" || Array.isArray(row.tokens)) {
      throw new ProtocolSettingsError(400, "style.tokens must be an object");
    }
    const tokenRow = row.tokens as Record<string, unknown>;
    rejectBanned(tokenRow, "style.tokens.");
    for (const key of Object.keys(tokenRow)) {
      if (!TOKEN_KEYS.has(key as keyof SessionSidebarStyleTokens)) {
        throw new ProtocolSettingsError(400, `Unknown style.tokens field: ${key}`);
      }
      const value = tokenRow[key];
      if (!isSessionSidebarColor(value)) {
        throw new ProtocolSettingsError(400, `style.tokens.${key} must be a hex or rgb/rgba color`);
      }
      tokens = { ...tokens, [key]: String(value).trim() };
    }
  }

  let canvas: SessionCanvasStyle = { ...current.canvas };
  if (row.canvas !== undefined) {
    if (!row.canvas || typeof row.canvas !== "object" || Array.isArray(row.canvas)) {
      throw new ProtocolSettingsError(400, "style.canvas must be an object");
    }
    const canvasRow = row.canvas as Record<string, unknown>;
    rejectBanned(canvasRow, "style.canvas.");
    for (const key of Object.keys(canvasRow)) {
      if (!CANVAS_KEYS.has(key)) {
        throw new ProtocolSettingsError(400, `Unknown style.canvas field: ${key}`);
      }
    }
    canvas = parseSessionCanvasStyle({
      background: canvasRow.background ?? current.canvas.background,
      stroke: canvasRow.stroke ?? current.canvas.stroke,
      zenMode:
        canvasRow.zen_mode ??
        canvasRow.zenMode ??
        canvasRow.zenModeEnabled ??
        canvasRow.zen ??
        current.canvas.zenMode,
      gridMode:
        canvasRow.grid_mode ??
        canvasRow.gridMode ??
        canvasRow.gridModeEnabled ??
        canvasRow.grid ??
        current.canvas.gridMode,
    });
  }

  const backgroundImage =
    row.background_image !== undefined || row.backgroundImage !== undefined
      ? String(row.background_image ?? row.backgroundImage ?? "").trim() || null
      : current.backgroundImage;

  return {
    prompt: current.prompt,
    generatedAt: current.generatedAt,
    backgroundImage,
    tokens,
    canvas,
  };
}
