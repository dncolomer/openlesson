import type { ProductAudience } from "@/lib/audience/terminology";
import { DEFAULT_APP_ORIGIN } from "@/lib/app-url";
import {
  coerceActivityEditorLocale,
  type ActivityEditorLocale,
} from "@/lib/activity-editor/languages";
import { hostedResultsGroupPath } from "@/lib/lti/session";
import { studentToolLabels } from "@/lib/lti/student-tools";
import { verificationFlowPublicPath } from "@/lib/protocols/verification-flow";

export type ActivityPublishedSummary = {
  activityId: string;
  publicToken: string;
  name: string;
  problem: string;
  durationMinutes: string;
  conversationLanguage: ActivityEditorLocale;
  tools: string[];
  referenceReady: boolean;
};

function text(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function parseActivityPublishedSummary(value: unknown): ActivityPublishedSummary | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const publicToken = text(row.publicToken).trim();
  const activityId = text(row.activityId).trim();
  if (!publicToken || !activityId) return null;
  const tools = Array.isArray(row.tools)
    ? row.tools.map((item) => text(item).trim()).filter(Boolean)
    : [];
  return {
    activityId,
    publicToken,
    name: text(row.name).trim(),
    problem: text(row.problem).trim(),
    durationMinutes: text(row.durationMinutes).trim(),
    conversationLanguage: coerceActivityEditorLocale(text(row.conversationLanguage) || "en"),
    tools,
    referenceReady: row.referenceReady === true,
  };
}

export function activityPublishedFromDraft(input: {
  activityId: string;
  publicToken: string;
  name?: string;
  problem?: string;
  durationMinutes?: string;
  conversationLanguage?: string;
  commands?: string;
  referenceReady?: boolean;
}): ActivityPublishedSummary {
  return {
    activityId: text(input.activityId).trim(),
    publicToken: text(input.publicToken).trim(),
    name: text(input.name).trim(),
    problem: text(input.problem).trim(),
    durationMinutes: text(input.durationMinutes).trim(),
    conversationLanguage: coerceActivityEditorLocale(text(input.conversationLanguage) || "en"),
    tools: studentToolLabels(text(input.commands)),
    referenceReady: input.referenceReady === true,
  };
}

export function activityParticipantPath(publicToken: string): string {
  return verificationFlowPublicPath(publicToken);
}

export function activityManagePath(publicToken: string, audience: ProductAudience): string {
  return hostedResultsGroupPath(publicToken, audience === "signed" ? "signed" : "lti");
}

export function activityAbsoluteUrl(origin: string, path: string): string {
  const base = String(origin || DEFAULT_APP_ORIGIN).replace(/\/$/, "");
  const next = path.startsWith("/") ? path : `/${path}`;
  return `${base}${next}`;
}

export function activityEmbedSnippet(url: string, title: string): string {
  const safeTitle = String(title || "Uncertain Systems activity")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
  return `<iframe src="${url}" title="${safeTitle}" loading="lazy" style="width:100%;min-height:720px;height:80vh;border:0;" allow="clipboard-write"></iframe>`;
}

export function summarizeProblem(problem: string, max = 220): string {
  const trimmed = String(problem || "").trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}
