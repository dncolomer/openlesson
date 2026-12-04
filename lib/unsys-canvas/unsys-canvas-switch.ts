/**
 * Default-off switch for the open-source Unsys Canvas board.
 * Query flag only — no env vars, no production data, no schema change.
 *
 * Turn on: `/v/{token}?unsysCanvas=1` (also `unsys_canvas=1`).
 * Authoring preview: `/preview/{token}?unsysCanvas=1`.
 */

export const UNSYS_CANVAS_QUERY_KEYS = ["unsysCanvas", "unsys_canvas"] as const;

const TRUTHY = new Set(["1", "true", "yes", "on"]);

function firstParam(
  source: unknown,
  key: string,
): string | null {
  if (source == null) return null;
  if (typeof source === "string") {
    const text = source.trim();
    if (!text) return null;
    try {
      const params = new URLSearchParams(text.startsWith("?") ? text.slice(1) : text);
      const value = params.get(key);
      return value == null ? null : value;
    } catch {
      return null;
    }
  }
  if (typeof URLSearchParams !== "undefined" && source instanceof URLSearchParams) {
    const value = source.get(key);
    return value == null ? null : value;
  }
  if (typeof source === "object" && !Array.isArray(source)) {
    const raw = (source as Record<string, unknown>)[key];
    if (Array.isArray(raw)) return raw[0] == null ? null : String(raw[0]);
    if (raw == null) return null;
    return String(raw);
  }
  return null;
}

/** True only when an explicit query flag is on. Missing/unknown → off. */
export function parseUnsysCanvasSwitch(source: unknown): boolean {
  for (const key of UNSYS_CANVAS_QUERY_KEYS) {
    const raw = firstParam(source, key);
    if (raw == null) continue;
    if (TRUTHY.has(raw.trim().toLowerCase())) return true;
    return false;
  }
  return false;
}
