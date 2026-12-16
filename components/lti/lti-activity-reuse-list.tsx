"use client";

import { FormEvent, KeyboardEvent, useId } from "react";
import {
  LTI_BTN,
  LTI_BTN_SECONDARY,
  LTI_CARD,
  LTI_HINT,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";

export type LtiReuseActivity = {
  id: string;
  name: string;
  challenge?: string;
  publicToken: string;
  embeddingsProblemId?: string;
};

export type LtiActivityReuseListProps = {
  activities: readonly LtiReuseActivity[];
  loading?: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onViewTree?: (embeddingsProblemId: string) => void;
  busy?: boolean;
  editor?: boolean;
  embedded?: boolean;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
};

function descriptionFor(activity: LtiReuseActivity): string {
  const text = String(activity.challenge || "").trim();
  return text || "Activity";
}

export function LtiActivityReuseList({
  activities,
  loading = false,
  selectedId,
  onSelect,
  onViewTree,
  busy = false,
  editor = false,
  embedded = false,
  onSubmit,
}: LtiActivityReuseListProps) {
  const labelId = useId();

  function focusRow(id: string) {
    const node = document.querySelector<HTMLElement>(
      `[data-lti-activity-reuse-row="${id}"] [role="radio"]`,
    );
    node?.focus();
  }

  function move(delta: number) {
    if (!activities.length) return;
    const current = Math.max(
      0,
      activities.findIndex((row) => row.id === selectedId),
    );
    const next = activities[(current + delta + activities.length) % activities.length];
    if (!next) return;
    onSelect(next.id);
    queueMicrotask(() => focusRow(next.id));
  }

  function onRowKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
    activity: LtiReuseActivity,
    form: HTMLFormElement | null,
  ) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
      return;
    }
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      onSelect(activity.id);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      onSelect(activity.id);
      if (form) {
        if (typeof form.requestSubmit === "function") form.requestSubmit();
        else form.submit();
      }
    }
  }

  return (
    <section className={embedded ? "min-w-0" : LTI_CARD} data-lti-deep-link-protocols="">
      <p className={LTI_LABEL} id={labelId}>
        Reuse one of your activities
      </p>
      {loading ? (
        <p className={`mt-4 ${LTI_HINT}`} data-lti-activity-reuse-loading="">
          Loading your activities…
        </p>
      ) : activities.length === 0 ? (
        <p className={`mt-4 ${LTI_HINT}`} data-lti-activity-reuse-empty="">
          No activities in this organization yet.
        </p>
      ) : (
        <div
          role="radiogroup"
          aria-labelledby={labelId}
          className="mt-4 min-w-0 divide-y divide-[var(--lti-border)] border border-[var(--lti-border)]"
          data-lti-activity-reuse-table=""
        >
          {activities.map((activity, index) => {
            const isSelected = selectedId === activity.id;
            const description = descriptionFor(activity);
            const treeProblemId = String(activity.embeddingsProblemId || "").trim();
            const tabIndex =
              isSelected || (!selectedId && index === 0) ? 0 : -1;
            return (
              <form
                key={activity.id}
                method="post"
                action="/api/lti/deep-link"
                className="min-w-0"
                onSubmit={editor ? onSubmit : undefined}
              >
                <input type="hidden" name="type" value="protocol" />
                <input type="hidden" name="id" value={activity.id} />
                <input type="hidden" name="name" value={activity.name} />
                <input type="hidden" name="publicToken" value={activity.publicToken} />
                <div
                  className={`flex min-w-0 cursor-pointer flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3 ${
                    isSelected ? "bg-[var(--lti-input-bg)]" : ""
                  }`}
                  data-lti-activity-reuse-row={activity.id}
                  data-lti-activity-reuse-selected={isSelected ? "" : undefined}
                  onClick={() => onSelect(activity.id)}
                >
                  <div
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={tabIndex}
                    className="flex min-w-0 flex-1 items-start gap-3 outline-none focus-visible:ring-1 focus-visible:ring-[var(--lti-fg)]"
                    onKeyDown={(event) =>
                      onRowKeyDown(event, activity, event.currentTarget.closest("form"))
                    }
                  >
                    <span
                      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        isSelected ? "border-[var(--lti-fg)]" : "border-[var(--lti-subtle)]"
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected ? (
                        <span className="h-2 w-2 rounded-full bg-[var(--lti-fg)]" />
                      ) : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[var(--lti-fg)]">{activity.name}</p>
                      <p
                        className={`text-sm font-normal normal-case tracking-normal text-[var(--lti-muted)] ${
                          isSelected ? "whitespace-normal break-words" : "truncate"
                        }`}
                        title={description}
                      >
                        {description}
                      </p>
                    </div>
                  </div>
                  {treeProblemId && onViewTree ? (
                    <button
                      type="button"
                      className={`${LTI_BTN_SECONDARY} w-full shrink-0 sm:w-auto`}
                      data-uncertainty-tree-view-open=""
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        onSelect(activity.id);
                        onViewTree(treeProblemId);
                      }}
                    >
                      View tree
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    className={`${isSelected ? LTI_BTN : LTI_BTN_SECONDARY} w-full shrink-0 sm:ml-auto sm:w-auto`}
                    disabled={busy}
                    data-lti-activity-reuse-select=""
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(activity.id);
                    }}
                  >
                    Select
                  </button>
                </div>
              </form>
            );
          })}
        </div>
      )}
    </section>
  );
}
