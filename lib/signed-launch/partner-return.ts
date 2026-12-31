import { normalizeRedirectUrl } from "@/lib/pow-api/tap-link-config";
import { customValue } from "@/lib/lti/resource-link";
import type { LtiLaunchSession } from "@/lib/lti/session";
import { appendReturnQuery } from "@/lib/signed-launch/urls";

const RETURN_LABEL_MAX = 40;

export type LaunchReturnTarget = {
  url: string;
  label: string | null;
};

export function normalizePartnerReturnLabel(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const stripped = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!stripped) return null;
  return stripped.slice(0, RETURN_LABEL_MAX);
}

export function launchReturnButtonLabel(label: string | null | undefined): string {
  const text = String(label || "").trim();
  return text ? `Back to ${text}` : "Back";
}

export function launchReturnFromSession(
  session: LtiLaunchSession | null | undefined,
): LaunchReturnTarget | null {
  if (!session) return null;
  const url = String(
    session.signedLaunch?.returnUrl || session.returnUrl || "",
  ).trim();
  if (!url) return null;
  const label =
    normalizePartnerReturnLabel(session.signedLaunch?.returnLabel) ||
    normalizePartnerReturnLabel(session.returnLabel) ||
    null;
  return { url, label };
}

export function launchReturnWithActivity(input: {
  target: LaunchReturnTarget | null;
  activityId?: string | null;
  version?: number | null;
}): LaunchReturnTarget | null {
  if (!input.target) return null;
  return {
    ...input.target,
    url: appendReturnQuery(input.target.url, {
      activity_id: input.activityId,
      version: input.version != null ? String(input.version) : null,
    }),
  };
}

function record(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** LTI launch_presentation.return_url, plus optional custom return_url / return_label. */
export function parseLtiPartnerReturn(input: {
  launchPresentation?: unknown;
  custom?: Record<string, string> | null;
}): LaunchReturnTarget | null {
  const presentation = record(input.launchPresentation);
  const custom = input.custom || {};
  const url =
    normalizeRedirectUrl(customValue(custom, "return_url", "returnUrl")) ||
    normalizeRedirectUrl(presentation?.return_url) ||
    normalizeRedirectUrl(presentation?.returnUrl);
  if (!url) return null;
  const label =
    normalizePartnerReturnLabel(customValue(custom, "return_label", "returnLabel")) ||
    normalizePartnerReturnLabel(presentation?.return_label) ||
    normalizePartnerReturnLabel(presentation?.returnLabel) ||
    null;
  return { url, label };
}

/** Open the partner URL in the top window (iframe breakout) or this tab. */
export function navigateToLaunchReturn(url: string): void {
  const href = String(url || "").trim();
  if (!href) return;
  try {
    window.open(href, "_top");
  } catch {
    window.location.assign(href);
  }
}
