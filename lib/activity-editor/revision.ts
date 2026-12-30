/** Activity content revision. Starts at 1. Bumps when an author saves text, tools, time, board, or reference. */

export const DEFAULT_ACTIVITY_REVISION = 1;

export function parseActivityRevision(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 1) return DEFAULT_ACTIVITY_REVISION;
  return n;
}

export function activityRevisionFromStoredRaw(raw: unknown): number {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_ACTIVITY_REVISION;
  }
  const row = raw as Record<string, unknown>;
  if (!Object.prototype.hasOwnProperty.call(row, "activity_revision")) {
    return DEFAULT_ACTIVITY_REVISION;
  }
  return parseActivityRevision(row.activity_revision);
}

export function stampActivityRevisionOnRaw(
  raw: unknown,
  revision: number,
): Record<string, unknown> {
  const base =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? { ...(raw as Record<string, unknown>) }
      : {};
  base.activity_revision = parseActivityRevision(revision);
  return base;
}
