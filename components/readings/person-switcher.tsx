"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { PersonAvatar } from "@/components/readings/person-avatar";
import {
  personResultsHref,
  personSwitcherIndexFromKey,
  personSwitcherOpensOnKey,
  personSwitcherOptionDomId,
  personSwitcherSelectedIndex,
  personSwitcherSelectsOnKey,
  type PersonSwitcherItem,
} from "@/lib/readings/person-switcher";

export type { PersonSwitcherItem };
export { personResultsHref };

const TRIGGER =
  "flex min-h-10 w-full items-center gap-2 border border-[var(--kr-border-strong)] bg-[var(--kr-surface)] px-2 py-1.5 text-left text-sm text-[var(--kr-ink)] outline-none hover:bg-[var(--kr-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--kr-ink)]";
const MENU =
  "absolute z-30 mt-1 max-h-64 w-full overflow-y-auto border border-[var(--kr-border-strong)] bg-[var(--kr-surface-elevated)] py-1 shadow-[var(--kr-shadow)]";

export function PersonSwitcher({
  people,
  currentId,
  resultsBasePath,
}: {
  people: readonly PersonSwitcherItem[];
  currentId: string;
  resultsBasePath: string;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const labelId = useId();
  const nameId = useId();
  const listId = useId();
  const selectedIndex = useMemo(
    () => personSwitcherSelectedIndex(people, currentId),
    [currentId, people],
  );
  const selected = people[selectedIndex] ?? people[0];
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);

  useEffect(() => {
    setActiveIndex(selectedIndex);
  }, [selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(
      `[data-person-switcher-option-index="${activeIndex}"]`,
    );
    node?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(selectedIndex);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, selectedIndex]);

  if (!people.length || !selected) return null;

  function close() {
    setOpen(false);
    setActiveIndex(selectedIndex);
  }

  function openMenu(nextIndex = selectedIndex) {
    setActiveIndex(nextIndex);
    setOpen(true);
  }

  function selectIndex(index: number) {
    const person = people[index];
    if (!person) return;
    if (person.id === currentId) {
      close();
      return;
    }
    const href = personResultsHref(resultsBasePath, person.id);
    if (typeof window !== "undefined") window.location.assign(href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      close();
      rootRef.current?.querySelector<HTMLButtonElement>("[data-person-switcher-trigger]")?.focus();
      return;
    }

    if (!open) {
      if (personSwitcherOpensOnKey(event.key)) {
        event.preventDefault();
        const next =
          personSwitcherIndexFromKey(people.length, selectedIndex, event.key) ?? selectedIndex;
        openMenu(next);
      }
      return;
    }

    const next = personSwitcherIndexFromKey(people.length, activeIndex, event.key);
    if (next != null) {
      event.preventDefault();
      setActiveIndex(next);
      return;
    }
    if (personSwitcherSelectsOnKey(event.key)) {
      event.preventDefault();
      selectIndex(activeIndex);
    }
  }

  const active = people[activeIndex] ?? selected;
  const activeId = personSwitcherOptionDomId(listId, active.id);

  return (
    <div
      ref={rootRef}
      className="relative w-full max-w-sm"
      data-person-switcher=""
      data-person-switcher-open={open ? "true" : "false"}
      onKeyDown={onKeyDown}
    >
      <p
        id={labelId}
        className="font-mono text-[10px] uppercase tracking-[2px] text-[var(--kr-ink-muted)]"
      >
        People
      </p>
      <button
        type="button"
        className={`${TRIGGER} mt-2`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${nameId}`}
        data-person-switcher-trigger=""
        onClick={() => (open ? close() : openMenu())}
      >
        <PersonAvatar personId={selected.id} label={selected.displayName} size={28} />
        <span id={nameId} className="min-w-0 flex-1 truncate">
          {selected.displayName}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          aria-hidden
          className={`shrink-0 text-[var(--kr-ink-muted)] ${open ? "rotate-180" : ""}`}
        >
          <path
            d="M2.25 4.25 6 8l3.75-3.75"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </button>
      <ul
        ref={listRef}
        id={listId}
        hidden={!open}
        role="listbox"
        tabIndex={-1}
        aria-labelledby={labelId}
        aria-activedescendant={open ? activeId : undefined}
        className={MENU}
        data-person-switcher-menu=""
      >
        {people.map((person, index) => {
          const selectedOption = person.id === currentId;
          const activeOption = index === activeIndex;
          const href = personResultsHref(resultsBasePath, person.id);
          return (
            <li key={person.id} role="none">
              <a
                id={personSwitcherOptionDomId(listId, person.id)}
                href={href}
                role="option"
                tabIndex={-1}
                aria-selected={selectedOption}
                data-person-switcher-option={person.id}
                data-person-switcher-option-index={index}
                data-hosted-results-open-person={person.id}
                data-hosted-results-demo-person={person.id}
                className={`flex min-h-10 items-center gap-2 px-2 py-1.5 text-sm ${
                  selectedOption
                    ? "bg-[var(--kr-ink)] text-[var(--kr-accent-fg)]"
                    : activeOption
                      ? "bg-[var(--kr-control-hover)] text-[var(--kr-ink)]"
                      : "text-[var(--kr-ink)] hover:bg-[var(--kr-control-hover)]"
                }`}
                onClick={(event) => {
                  if (person.id === currentId) {
                    event.preventDefault();
                    close();
                  }
                }}
              >
                <PersonAvatar personId={person.id} label={person.displayName} size={28} />
                <span className="min-w-0 flex-1 truncate">{person.displayName}</span>
                {selectedOption ? (
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em]">
                    Selected
                  </span>
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
