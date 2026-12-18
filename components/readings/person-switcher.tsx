"use client";

import { PersonAvatar } from "@/components/readings/person-avatar";

export type PersonSwitcherItem = {
  id: string;
  displayName: string;
};

export function personResultsHref(resultsBasePath: string, personId: string): string {
  const base = String(resultsBasePath || "").replace(/\/$/, "");
  return `${base}/people/${encodeURIComponent(personId)}`;
}

export function PersonSwitcher({
  people,
  currentId,
  resultsBasePath,
}: {
  people: readonly PersonSwitcherItem[];
  currentId: string;
  resultsBasePath: string;
}) {
  if (!people.length) return null;
  return (
    <nav
      className="flex flex-wrap gap-2"
      aria-label="People"
      data-person-switcher=""
    >
      {people.map((person) => {
        const selected = person.id === currentId;
        const href = personResultsHref(resultsBasePath, person.id);
        return (
          <a
            key={person.id}
            href={href}
            data-hosted-results-open-person={person.id}
            data-hosted-results-demo-person={person.id}
            aria-current={selected ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 border px-2 py-1.5 text-sm ${
              selected
                ? "border-[var(--kr-ink)] bg-[var(--kr-ink)] text-[var(--kr-accent-fg)]"
                : "border-[var(--kr-border-strong)] bg-[var(--kr-surface)] text-[var(--kr-ink)] hover:bg-[var(--kr-control-hover)]"
            }`}
          >
            <PersonAvatar personId={person.id} label={person.displayName} size={28} />
            <span className="max-w-[10rem] truncate">{person.displayName}</span>
          </a>
        );
      })}
    </nav>
  );
}
