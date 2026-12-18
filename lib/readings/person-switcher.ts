export type PersonSwitcherItem = {
  id: string;
  displayName: string;
};

export function personResultsHref(resultsBasePath: string, personId: string): string {
  const raw = String(resultsBasePath || "");
  const queryAt = raw.indexOf("?");
  const path = (queryAt >= 0 ? raw.slice(0, queryAt) : raw).replace(/\/$/, "");
  const query = queryAt >= 0 ? raw.slice(queryAt) : "";
  return `${path}/people/${encodeURIComponent(personId)}${query}`;
}

export function personSwitcherSelectedIndex(
  people: readonly Pick<PersonSwitcherItem, "id">[],
  currentId: string,
): number {
  const index = people.findIndex((person) => person.id === currentId);
  return index < 0 ? 0 : index;
}

export function personSwitcherIndexFromKey(
  length: number,
  currentIndex: number,
  key: string,
): number | null {
  if (length <= 0) return null;
  const last = length - 1;
  const clamped = Math.min(Math.max(currentIndex, 0), last);
  if (key === "ArrowDown") return Math.min(clamped + 1, last);
  if (key === "ArrowUp") return Math.max(clamped - 1, 0);
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}

export function personSwitcherSelectsOnKey(key: string): boolean {
  return key === "Enter" || key === " " || key === "Spacebar";
}

export function personSwitcherOpensOnKey(key: string): boolean {
  return key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End";
}

export function personSwitcherOptionDomId(listId: string, personId: string): string {
  return `${listId}-option-${personId.replace(/[^A-Za-z0-9_-]/g, "_")}`;
}
