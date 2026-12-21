export const ACTIVITY_EDITOR_ROOT = "/author";

export function activityEditorPath(draftToken: string): string {
  return `${ACTIVITY_EDITOR_ROOT}/${encodeURIComponent(String(draftToken || "").trim())}`;
}

export function activityEditorBoardPath(draftToken: string): string {
  return `${activityEditorPath(draftToken)}/board`;
}

export function activityEditorReferencePath(draftToken: string): string {
  return `${activityEditorPath(draftToken)}/reference`;
}

export function activityEditorReadyPath(draftToken: string): string {
  return `${activityEditorPath(draftToken)}/ready`;
}

export function activityEditorUrl(origin: string, draftToken: string): string {
  const base = String(origin || "").replace(/\/$/, "");
  return `${base}${activityEditorPath(draftToken)}`;
}

export function activityEditorApiPath(draftToken: string): string {
  return `/api/editor/${encodeURIComponent(String(draftToken || "").trim())}`;
}
