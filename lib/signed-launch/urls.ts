import { SIGNED_LAUNCH_PATH } from "@/lib/signed-launch/types";

export function signedLaunchPath(token: string): string {
  return `${SIGNED_LAUNCH_PATH}/${encodeURIComponent(token)}`;
}

export function signedLaunchUrl(origin: string, token: string): string {
  const base = String(origin || "").replace(/\/$/, "");
  return `${base}${signedLaunchPath(token)}`;
}

export function signedIssuer(organizationId: string): string {
  const org = String(organizationId || "").trim();
  return `https://signed.uncertain.systems/${encodeURIComponent(org)}`;
}

export function appendReturnQuery(
  returnUrl: string,
  params: Record<string, string | null | undefined>,
): string {
  const url = new URL(returnUrl);
  for (const [key, value] of Object.entries(params)) {
    const text = String(value || "").trim();
    if (text) url.searchParams.set(key, text);
  }
  return url.toString();
}
