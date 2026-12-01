import { customValue } from "@/lib/lti/resource-link";

export type LtiColorScheme = "light" | "dark";

const THEME_CUSTOM_KEYS = [
  "theme",
  "color_scheme",
  "colorscheme",
  "colorScheme",
  "appearance",
  "prefers_color_scheme",
  "prefersColorScheme",
] as const;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function parseLtiColorSchemeToken(value: unknown): LtiColorScheme | null {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");
  if (!raw || raw.startsWith("$")) return null;
  if (
    raw === "light" ||
    raw === "white" ||
    raw === "day" ||
    raw === "light-theme"
  ) {
    return "light";
  }
  if (raw === "dark" || raw === "black" || raw === "night" || raw === "dark-theme") {
    return "dark";
  }
  return null;
}

function parseDarkModeFlag(value: unknown): LtiColorScheme | null {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return null;
  if (raw === "true" || raw === "1" || raw === "yes" || raw === "on" || raw === "dark") {
    return "dark";
  }
  if (raw === "false" || raw === "0" || raw === "no" || raw === "off" || raw === "light") {
    return "light";
  }
  return null;
}

export function ltiThemeFromCustom(custom: Record<string, string> | null | undefined): LtiColorScheme | null {
  if (!custom) return null;
  const named = parseLtiColorSchemeToken(customValue(custom, ...THEME_CUSTOM_KEYS));
  if (named) return named;
  return parseDarkModeFlag(customValue(custom, "dark_mode", "darkmode", "is_dark"));
}

export function ltiThemeFromLaunchPresentation(value: unknown): LtiColorScheme | null {
  const row = asRecord(value);
  if (!row) return parseLtiColorSchemeToken(value);
  return (
    parseLtiColorSchemeToken(row.theme) ||
    parseLtiColorSchemeToken(row.color_scheme) ||
    parseLtiColorSchemeToken(row.colorscheme) ||
    parseLtiColorSchemeToken(row.appearance) ||
    parseDarkModeFlag(row.dark_mode ?? row.darkmode)
  );
}

/**
 * LMS hint only. Null means the iframe should follow prefers-color-scheme.
 * Custom params win over launch_presentation. document_target is not a theme.
 */
export function resolveLtiLaunchTheme(input: {
  custom?: Record<string, string> | null;
  launchPresentation?: unknown;
}): LtiColorScheme | null {
  return (
    ltiThemeFromCustom(input.custom) || ltiThemeFromLaunchPresentation(input.launchPresentation)
  );
}
