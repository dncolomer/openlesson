export const DEFAULT_PAGE_LIMIT = 100;
export const MAX_PAGE_LIMIT = 200;

export function parsePageLimit(value: unknown): number {
  if (value == null || value === "") return DEFAULT_PAGE_LIMIT;
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_PAGE_LIMIT;
  return Math.min(MAX_PAGE_LIMIT, Math.max(1, Math.floor(n)));
}

export function paginateCollection<T extends { id: string }>(
  items: readonly T[],
  searchParams: { get(name: string): string | null },
): { page: T[]; next_cursor: string | null; limit: number } {
  const limit = parsePageLimit(searchParams.get("limit"));
  const cursor = String(searchParams.get("cursor") || "").trim();
  const sorted = [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let start = 0;
  if (cursor) {
    const index = sorted.findIndex((item) => item.id === cursor);
    start = index >= 0 ? index + 1 : sorted.length;
  }
  const page = sorted.slice(start, start + limit);
  const more = start + page.length < sorted.length;
  return {
    page,
    next_cursor: more && page.length ? page[page.length - 1]!.id : null,
    limit,
  };
}
