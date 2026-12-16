const ORIGIN = /^https?:\/\/[^\s/]+$/i;

export function normalizeFrameAncestor(value: unknown): string | null {
  const raw = String(value || "").trim();
  if (!raw || raw === "'self'" || raw === "*") return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    if (ORIGIN.test(raw)) return raw.replace(/\/$/, "");
    return null;
  }
}

/** CSP frame-ancestors: this site, registered LMS origins, and the partner allowlist. */
export function frameAncestorsDirective(origins: readonly string[]): string {
  const list = ["'self'"];
  for (const origin of origins) {
    const normalized = normalizeFrameAncestor(origin);
    if (normalized && !list.includes(normalized)) list.push(normalized);
  }
  return `frame-ancestors ${list.join(" ")}`;
}

export function frameAncestorsFromEnv(env: NodeJS.ProcessEnv = process.env): string[] {
  return String(env.FRAME_ANCESTORS || "")
    .split(/[\s,]+/)
    .map((part) => normalizeFrameAncestor(part))
    .filter((part): part is string => Boolean(part));
}
