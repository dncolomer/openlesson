/**
 * University study codes for public / LTI pilots.
 * Labels live elsewhere; this app only stores the code on the work trace.
 */

export const STUDY_CODE_QUERY_KEYS = ["study_code", "identity", "id", "candidate_id"] as const;

const STUDY_CODE_MAX = 200;

export function normalizeStudyCode(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, STUDY_CODE_MAX);
}

function readParam(
  source:
    | URLSearchParams
    | { get?: (key: string) => string | null }
    | Record<string, string | string[] | null | undefined>
    | null
    | undefined,
  key: string,
): string {
  if (!source) return "";
  if (typeof (source as URLSearchParams).get === "function") {
    return normalizeStudyCode((source as URLSearchParams).get(key));
  }
  const raw = (source as Record<string, unknown>)[key];
  if (Array.isArray(raw)) return normalizeStudyCode(raw[0]);
  return normalizeStudyCode(raw);
}

/** Prefer an explicit study_code, then the identity aliases used on launch URLs. */
export function parseStudyCode(
  source:
    | URLSearchParams
    | { get?: (key: string) => string | null }
    | Record<string, string | string[] | null | undefined>
    | null
    | undefined,
): string {
  for (const key of STUDY_CODE_QUERY_KEYS) {
    const value = readParam(source, key);
    if (value) return value;
  }
  return "";
}

export function studyCodeFromLtiCustom(
  custom: Record<string, string> | null | undefined,
): string {
  if (!custom) return "";
  return (
    normalizeStudyCode(custom.study_code) ||
    normalizeStudyCode(custom.studyCode) ||
    normalizeStudyCode(custom.studycode)
  );
}

export function studyCodeFromMetadata(metadata: unknown): string {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return "";
  const record = metadata as Record<string, unknown>;
  return (
    normalizeStudyCode(record.study_code) ||
    normalizeStudyCode(record.studyCode) ||
    ""
  );
}

export function withStudyCodeMetadata(
  metadata: Record<string, unknown>,
  studyCode: string | null | undefined,
): Record<string, unknown> {
  const code = normalizeStudyCode(studyCode);
  if (!code) return metadata;
  return { ...metadata, study_code: code };
}

export function parseRequireStudyCode(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (value === false || value === 0) return false;
  if (typeof value === "string") {
    const text = value.trim().toLowerCase();
    if (text === "true" || text === "1" || text === "yes") return true;
    if (text === "false" || text === "0" || text === "no") return false;
  }
  return false;
}
