"use client";

import {
  ACTIVITY_EDITOR_WIZARD_STEPS,
  type ActivityEditorWizardStepId,
} from "@/lib/activity-editor/wizard";
import { AE_LABEL } from "@/components/activity-editor/authoring-chrome";

export function ActivityWizardStepper({
  step,
  maxReached,
  onSelect,
}: {
  step: ActivityEditorWizardStepId;
  maxReached: ActivityEditorWizardStepId;
  onSelect: (next: ActivityEditorWizardStepId) => void;
}) {
  return (
    <nav aria-label="Activity steps" data-activity-wizard-stepper="">
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[var(--kr-border)]">
        {ACTIVITY_EDITOR_WIZARD_STEPS.map((row, index) => {
          const current = row.id === step;
          const reachable = row.id <= maxReached;
          const done = row.id < step;
          return (
            <li key={row.id} className="min-w-0">
              <button
                type="button"
                className={`flex w-full flex-col items-start gap-1 border-b-2 px-3 py-3 text-left sm:px-4 ${
                  current
                    ? "border-[var(--kr-accent-primary)] text-[var(--kr-ink)]"
                    : done
                      ? "border-transparent text-[var(--kr-ink)]"
                      : "border-transparent text-[var(--kr-ink-muted)]"
                }`}
                aria-current={current ? "step" : undefined}
                aria-disabled={!reachable}
                disabled={!reachable}
                data-activity-wizard-step-tab={row.id}
                onClick={() => reachable && onSelect(row.id)}
              >
                <span className={AE_LABEL}>
                  {index + 1}
                  {done ? " · Done" : current ? " · Now" : ""}
                </span>
                <span className="text-sm leading-5">{row.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
