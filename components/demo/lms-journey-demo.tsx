"use client";

import { useMemo, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { ThreeReadingsView } from "@/components/readings/three-readings-view";
import { UncertaintyTreeView } from "@/components/uncertainty-tree/uncertainty-tree-view";
import {
  LMS_DEMO_CATALOG_PROBLEM,
  LMS_DEMO_STUDENT_RUNS,
  LMS_JOURNEY_FILM_STEPS,
  lmsJourneyChrome,
  type LmsJourneyKind,
} from "@/lib/demo/lms-journey";
import type { RegionDemoTheme } from "@/lib/demo/region-theme";
import type { ThreeReadingsModel } from "@/lib/readings/three-readings";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import { UNCERTAINTY_TREE_VIEW_HINT, UNCERTAINTY_TREE_VIEW_TITLE } from "@/lib/uncertainty-tree-view";

const CARD = "kr-card rounded-none p-5 sm:p-6";
const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";

export function LmsJourneyDemo({
  lms,
  readings,
  tree,
}: {
  lms: LmsJourneyKind;
  readings: ThreeReadingsModel;
  tree: SessionBranchModel;
}) {
  const chrome = lmsJourneyChrome(lms);
  const [theme, setTheme] = useState<RegionDemoTheme>("dark");
  const [stepId, setStepId] = useState(LMS_JOURNEY_FILM_STEPS[0]?.id ?? "add-activity");
  const step = useMemo(
    () => LMS_JOURNEY_FILM_STEPS.find((row) => row.id === stepId) ?? LMS_JOURNEY_FILM_STEPS[0],
    [stepId],
  );

  return (
    <div
      className="flex max-w-full flex-col overflow-x-hidden bg-[var(--kr-bg)] text-[var(--kr-ink)] max-md:min-h-dvh md:min-h-dvh"
      data-public-knowledge-region-shell=""
      data-region-theme={theme}
      data-lms-journey-demo={lms}
      data-demo-canvas={lms === "canvas" ? "" : undefined}
      data-demo-moodle={lms === "moodle" ? "" : undefined}
    >
      <header className="shrink-0 border-b border-[var(--kr-border)] bg-[var(--kr-surface)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className={LABEL}>Uncertain Systems</p>
            <h1 className="text-base font-semibold text-[var(--kr-ink)]">{chrome.lmsLabel}</h1>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{chrome.courseLabel}</p>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{LMS_DEMO_CATALOG_PROBLEM.name}</p>
          </div>
          <div
            className="kr-seg-track inline-flex items-center p-0.5"
            role="group"
            aria-label="Appearance mode"
            data-knowledge-region-theme-toggle=""
          >
            <button
              type="button"
              aria-pressed={theme === "light"}
              aria-label="Light mode"
              className="kr-seg-btn inline-flex min-h-8 items-center gap-1.5 px-2.5 text-xs font-medium"
              data-knowledge-region-theme-option="light"
              onClick={() => setTheme("light")}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden />
              <span>Light</span>
            </button>
            <button
              type="button"
              aria-pressed={theme === "dark"}
              aria-label="Black mode"
              className="kr-seg-btn inline-flex min-h-8 items-center gap-1.5 px-2.5 text-xs font-medium"
              data-knowledge-region-theme-option="dark"
              onClick={() => setTheme("dark")}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden />
              <span>Black</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        <nav aria-label="Professor journey" data-lms-journey-steps="">
          <ol className="flex flex-wrap gap-2">
            {LMS_JOURNEY_FILM_STEPS.map((row, index) => {
              const selected = row.id === step?.id;
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    className={`min-h-10 rounded-none border px-3 py-2 text-left text-sm ${
                      selected
                        ? "border-[var(--kr-ink)] bg-[var(--kr-surface)] text-[var(--kr-ink)]"
                        : "border-[var(--kr-border)] text-[var(--kr-ink-secondary)]"
                    }`}
                    aria-current={selected ? "step" : undefined}
                    data-lms-journey-step={row.id}
                    onClick={() => setStepId(row.id)}
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
                      {index + 1}
                    </span>
                    <span className="ml-2">{row.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <section className={CARD} data-lms-journey-panel={step?.id}>
          <p className={LABEL}>{step?.title}</p>
          <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">{step?.body}</p>
          {step?.id === "add-activity" ? <AddActivityPanel lms={lms} hint={chrome.addActivityHint} /> : null}
          {step?.id === "pick-or-create" ? <PickCreatePanel /> : null}
          {step?.id === "get-ready" ? <GetReadyPanel /> : null}
          {step?.id === "tree" ? (
            <div className="mt-4" data-uncertainty-tree-panel="">
              <p className="text-sm font-medium text-[var(--kr-ink)]">{UNCERTAINTY_TREE_VIEW_TITLE}</p>
              <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{UNCERTAINTY_TREE_VIEW_HINT}</p>
              <div className="mt-4">
                <UncertaintyTreeView model={tree} />
              </div>
            </div>
          ) : null}
          {step?.id === "students" ? <StudentsPanel /> : null}
          {step?.id === "class-view" ? (
            <div className="mt-4">
              <ThreeReadingsView model={readings} />
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function AddActivityPanel({ lms, hint }: { lms: LmsJourneyKind; hint: string }) {
  const tool =
    lms === "moodle" ? "Uncertain Systems · University of Rookmere" : "Uncertain Systems";
  return (
    <div className="mt-4 space-y-3 text-sm text-[var(--kr-ink-secondary)]" data-lms-journey-add-activity="">
      <p>{hint}</p>
      <p className="border border-[var(--kr-border)] bg-[var(--kr-surface)] px-3 py-3 text-[var(--kr-ink)]">
        {tool}
      </p>
    </div>
  );
}

function PickCreatePanel() {
  const problem = LMS_DEMO_CATALOG_PROBLEM;
  return (
    <div className="mt-4 space-y-3" data-lms-journey-catalog="">
      <div className="border border-[var(--kr-border)] bg-[var(--kr-surface)] px-3 py-3">
        <p className="text-sm font-medium text-[var(--kr-ink)]">{problem.name}</p>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{problem.challenge}</p>
        <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">
          Ready catalog problem. Reference embeddings from a professor canvas solve. Tree and labelled
          set are already on the problem.
        </p>
      </div>
      <p className="text-sm text-[var(--kr-ink-secondary)]">
        You may also write a new problem and solve it once on the canvas. If you skip that, Uncertain
        Systems generates a reference.
      </p>
    </div>
  );
}

function GetReadyPanel() {
  return (
    <ul className="mt-4 space-y-2 text-sm text-[var(--kr-ink-secondary)]" data-lms-journey-ready="">
      <li>Reference embeddings: professor</li>
      <li>Uncertainty tree: ready</li>
      <li>Labelled simulated set: {LMS_DEMO_CATALOG_PROBLEM.labelledCount}</li>
    </ul>
  );
}

function StudentsPanel() {
  return (
    <div className="mt-4 space-y-3" data-lms-journey-students="">
      <p className="text-sm text-[var(--kr-ink-secondary)]">
        Students open the activity from the course and work on the canvas. These three runs are labelled
        simulated.
      </p>
      <ul className="space-y-2">
        {LMS_DEMO_STUDENT_RUNS.map((row) => (
          <li
            key={row.id}
            className="border border-[var(--kr-border)] bg-[var(--kr-surface)] px-3 py-3"
            data-lms-journey-student={row.id}
          >
            <p className="text-sm font-medium text-[var(--kr-ink)]">{row.displayName}</p>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{row.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
