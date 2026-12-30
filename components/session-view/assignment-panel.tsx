"use client";

import { useState } from "react";
import {
  sessionAssignmentHasText,
  type SessionAssignment,
} from "@/lib/session-assignment";

export function AssignmentPanel({
  assignment,
  finishHint,
  defaultOpen = true,
}: {
  assignment: SessionAssignment;
  finishHint?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const hasText = sessionAssignmentHasText(assignment);
  if (!hasText && !finishHint) return null;
  const title = assignment.title.trim() || "Activity";
  return (
    <section
      data-session-assignment-panel=""
      data-session-assignment-open={open ? "true" : "false"}
      className="shrink-0 border-b"
      style={{ borderColor: "var(--session-sidebar-border, rgba(255,255,255,0.18))" }}
    >
      <button
        type="button"
        data-session-assignment-toggle=""
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span
          className="min-w-0 truncate font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: "var(--session-sidebar-text, #e8eaee)" }}
        >
          Assignment
        </span>
        <span
          className="shrink-0 font-mono text-[10px] uppercase tracking-wider"
          style={{ color: "var(--session-sidebar-muted, rgba(232,234,238,0.55))" }}
        >
          {open ? "Hide" : "Show"}
        </span>
      </button>
      {open ? (
        <div data-session-assignment-body="" className="max-h-56 overflow-y-auto px-3 pb-3">
          <h2
            data-session-assignment-title=""
            className="font-serif text-base leading-snug"
            style={{ color: "var(--session-sidebar-text, #e8eaee)" }}
          >
            {title}
          </h2>
          {assignment.problem ? (
            <p
              data-session-assignment-problem=""
              className="mt-2 whitespace-pre-wrap font-mono text-[12px] leading-snug"
              style={{ color: "var(--session-sidebar-text, #e8eaee)" }}
            >
              {assignment.problem}
            </p>
          ) : null}
          {assignment.instructions ? (
            <p
              data-session-assignment-instructions=""
              className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-snug"
              style={{ color: "var(--session-sidebar-muted, rgba(232,234,238,0.75))" }}
            >
              {assignment.instructions}
            </p>
          ) : null}
          {finishHint ? (
            <p
              data-session-assignment-finish=""
              className="mt-3 font-mono text-[11px] leading-snug"
              style={{ color: "var(--session-sidebar-muted, rgba(232,234,238,0.75))" }}
            >
              {finishHint}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="sr-only">Assignment hidden. Press Show to read it again.</p>
      )}
    </section>
  );
}
