"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  pruneStudioSelectedIds,
  studioMultiSelectSummary,
  studioOptionMatchesQuery,
  toggleStudioSelectedId,
  uniqueStudioIds,
  type StudioSelectOption,
} from "@/lib/regions/knowledge-region-view";

export function StudioMultiSelect({
  label,
  options,
  selected,
  onChange,
  emptyLabel,
  plural,
  allLabel,
  searchPlaceholder = "Search",
  marker,
  compact = false,
  showSearch = true,
  themed = false,
}: {
  label: string;
  options: readonly StudioSelectOption[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  emptyLabel: string;
  plural: string;
  allLabel?: string;
  searchPlaceholder?: string;
  marker: string;
  compact?: boolean;
  showSearch?: boolean;
  themed?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuAlign, setMenuAlign] = useState<"left" | "right">("left");

  const availableIds = useMemo(() => options.map((option) => option.id), [options]);
  const chosen = useMemo(
    () => pruneStudioSelectedIds(selected, availableIds),
    [availableIds, selected],
  );
  const visible = useMemo(
    () => options.filter((option) => studioOptionMatchesQuery(option, query)),
    [options, query],
  );
  const summary = studioMultiSelectSummary(
    chosen,
    options,
    emptyLabel,
    plural,
    allLabel,
    compact,
  );

  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    setMenuAlign(rect.left + 288 > window.innerWidth - 12 ? "right" : "left");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (showSearch) searchRef.current?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, showSearch]);

  function commit(ids: string[]) {
    onChange(uniqueStudioIds(ids));
  }

  return (
    <div
      ref={rootRef}
      className={
        compact
          ? "relative flex min-w-0 w-full flex-col gap-0.5"
          : "relative"
      }
    >
      <p
        className={
          themed
            ? "font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]"
            : compact
              ? "text-[10px] uppercase tracking-wide text-neutral-500"
              : "mb-0.5 text-[11px] text-neutral-400"
        }
      >
        {label}
      </p>
      <button
        type="button"
        className={
          themed
            ? "kr-select flex min-h-9 w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-[2px] px-2.5 py-1.5 text-left font-mono text-xs outline-none"
            : compact
              ? "flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-none border border-white/20 bg-black px-2 py-1 text-left font-mono text-[11px] text-white outline-none hover:border-white/50 focus:border-white/60"
              : "flex min-w-[11rem] max-w-[18rem] items-center justify-between gap-2 overflow-hidden rounded-none border border-white/20 bg-black px-2 py-1 text-left font-mono text-[11px] text-white outline-none hover:border-white/50 focus:border-white/60"
        }
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        data-data-studio-select={marker}
        {...{ [marker]: chosen.join(",") }}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="min-w-0 flex-1 truncate">{summary}</span>
        <span
          className={
            themed ? "shrink-0 text-[var(--kr-ink-muted)]" : "shrink-0 text-neutral-500"
          }
        >
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open ? (
        <div
          className={
            themed
              ? `${
                  menuAlign === "right" ? "right-0" : "left-0"
                } absolute z-30 mt-1 w-[min(18rem,calc(100vw-1.5rem))] rounded-[2px] border border-[var(--kr-border-strong)] bg-[var(--kr-surface-elevated)] shadow-[var(--kr-shadow)]`
              : menuAlign === "right"
                ? "absolute right-0 z-30 mt-1 w-[min(18rem,calc(100vw-1.5rem))] border border-white/20 bg-black shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
                : "absolute left-0 z-30 mt-1 w-[min(18rem,calc(100vw-1.5rem))] border border-white/20 bg-black shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
          }
          data-data-studio-select-menu={marker}
          data-data-studio-select-align={menuAlign}
        >
          {showSearch ? (
          <div
            className={
              themed ? "border-b border-[var(--kr-border)] p-1.5" : "border-b border-white/15 p-1.5"
            }
          >
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              className={
                themed
                  ? "kr-select w-full min-w-0 rounded-[2px] px-2 py-1 font-mono text-xs outline-none placeholder:text-[var(--kr-ink-muted)]"
                  : "w-full min-w-0 rounded-none border border-white/20 bg-black px-2 py-1 font-mono text-[11px] text-white outline-none placeholder:text-neutral-600 focus:border-white/60"
              }
              data-data-studio-select-search={marker}
            />
          </div>
          ) : null}
          <div
            className={
              themed
                ? "flex items-center justify-between gap-2 border-b border-[var(--kr-border)] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--kr-ink-muted)]"
                : "flex items-center justify-between gap-2 border-b border-white/10 px-2 py-1 text-[10px] text-neutral-500"
            }
          >
            <button
              type="button"
              className={themed ? "hover:text-[var(--kr-ink)]" : "hover:text-white"}
              onClick={() =>
                commit(uniqueStudioIds([...chosen, ...visible.map((option) => option.id)]))
              }
              data-data-studio-select-all={marker}
            >
              Select visible
            </button>
            <button
              type="button"
              className={themed ? "hover:text-[var(--kr-ink)]" : "hover:text-white"}
              onClick={() => commit([])}
              data-data-studio-select-clear={marker}
            >
              Clear
            </button>
          </div>
          <ul
            className="max-h-56 overflow-y-auto py-1"
            role="listbox"
            aria-multiselectable="true"
            data-data-studio-select-options={marker}
          >
            {visible.length === 0 ? (
              <li
                className={
                  themed
                    ? "px-2.5 py-1.5 text-xs text-[var(--kr-ink-muted)]"
                    : "px-2 py-1.5 text-[11px] text-neutral-500"
                }
              >
                No matches
              </li>
            ) : (
              visible.map((option) => {
                const checked = chosen.includes(option.id);
                return (
                  <li key={option.id}>
                    <label
                      className={
                        themed
                          ? "flex cursor-pointer items-start gap-2 px-2.5 py-1.5 text-xs text-[var(--kr-ink)] hover:bg-[var(--kr-control-hover)]"
                          : "flex cursor-pointer items-start gap-2 px-2 py-1 text-[11px] text-white/90 hover:bg-white/10"
                      }
                      data-data-studio-select-option={option.id}
                      data-data-studio-select-checked={checked ? "true" : "false"}
                    >
                      <input
                        type="checkbox"
                        className={themed ? "mt-0.5" : "mt-0.5 accent-white"}
                        checked={checked}
                        onChange={() => commit(toggleStudioSelectedId(chosen, option.id))}
                      />
                      <span className="min-w-0 leading-snug">
                        <span className="block truncate font-mono">{option.label}</span>
                        {option.keywords ? (
                          <span
                            className={
                              themed
                                ? "block truncate text-[10px] text-[var(--kr-ink-muted)]"
                                : "block truncate text-[10px] text-neutral-500"
                            }
                          >
                            {option.keywords}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
