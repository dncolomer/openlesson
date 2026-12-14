/**
 * Refuse state-changing requests that declare a cross-site fetch.
 * Missing Sec-Fetch-Site is allowed (older browsers, server-to-server tests).
 */
export function sameOriginFetchSiteAllowed(request: { headers: { get(name: string): string | null } }): boolean {
  const site = String(request.headers.get("sec-fetch-site") || "")
    .trim()
    .toLowerCase();
  if (!site) return true;
  return site === "same-origin" || site === "none";
}
