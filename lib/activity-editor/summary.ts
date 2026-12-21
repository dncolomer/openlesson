import {
  CANVAS_POWER_TOOLS,
  STUDENT_TOOL_PRESETS,
  studentToolsFromCommandsJson,
} from "@/lib/lti/student-tools";
import {
  activityEditorLanguageNames,
  coerceActivityEditorLocale,
} from "@/lib/activity-editor/languages";

export function activityEditorToolsSummary(commands: string): string {
  const selection = studentToolsFromCommandsJson(commands);
  const names: string[] = [];
  for (const id of selection.presetIds) {
    const row = STUDENT_TOOL_PRESETS.find((tool) => tool.id === id);
    if (row?.name) names.push(row.name);
  }
  for (const id of selection.powerToolIds) {
    const row = CANVAS_POWER_TOOLS.find((tool) => tool.id === id);
    if (row?.name) names.push(row.name);
  }
  for (const extra of selection.extra) {
    if (extra.label) names.push(extra.label);
  }
  return names.length ? names.join(", ") : "Canvas only";
}

export function activityEditorLanguageLabel(locale: string): string {
  const code = coerceActivityEditorLocale(locale);
  return activityEditorLanguageNames[code] || "English";
}

export function activityEditorTimeLimitLabel(minutes: string): string {
  const trimmed = String(minutes || "").trim();
  if (!trimmed) return "No timer";
  return `${trimmed} min`;
}
