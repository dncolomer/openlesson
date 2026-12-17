"use client";

import {
  HOSTED_MOODLE_LMS_HREF,
  PUBLIC_DEMO_MOODLE_PATH,
  PUBLIC_DEMO_RESULTS_PATH,
  PUBLIC_DEMO_WORK_PATH,
} from "@/lib/demo/demo-hub";
import { LMS_DEMO_CATALOG_PROBLEM } from "@/lib/demo/lms-journey";
import { HostedAppearanceToggle } from "@/components/hosted-appearance-shell";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";
const CARD = "kr-card rounded-none p-6 sm:p-8";

export function DemoHub() {
  return (
    <main
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-demo-hub=""
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className={LABEL}>Uncertain Systems · Demo data</p>
            <h1 className="mt-2 font-serif text-4xl text-[var(--kr-ink)] sm:text-5xl">Demo</h1>
            <p className="mt-3 max-w-2xl text-base text-[var(--kr-ink-secondary)]">
              One place to show the product in a presentation. Labelled simulated class. No launch
              cookie. No production read or write.
            </p>
          </div>
          <HostedAppearanceToggle className="hosted-appearance-toggle" inline />
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          <a
            href={PUBLIC_DEMO_WORK_PATH}
            className={`${CARD} block hover:border-[var(--kr-border-strong)]`}
            data-demo-hub-launch-canvas=""
          >
            <p className={LABEL}>1</p>
            <h2 className="mt-3 font-serif text-2xl text-[var(--kr-ink)]">Open the canvas</h2>
            <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
              {LMS_DEMO_CATALOG_PROBLEM.name}. Work the problem on the board the same way a learner
              does.
            </p>
            <p className="mt-6 text-sm text-[var(--kr-ink)]">Launch canvas</p>
          </a>
          <a
            href={PUBLIC_DEMO_RESULTS_PATH}
            className={`${CARD} block hover:border-[var(--kr-border-strong)]`}
            data-demo-hub-launch-results=""
          >
            <p className={LABEL}>2</p>
            <h2 className="mt-3 font-serif text-2xl text-[var(--kr-ink)]">Open class results</h2>
            <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
              Three readings with visuals: Reference distance, Skills taxonomies, and AI use. See how
              many people sit in each type.
            </p>
            <p className="mt-6 text-sm text-[var(--kr-ink)]">Launch results</p>
          </a>
        </div>

        <section className={CARD} data-demo-hub-moodle="">
          <p className={LABEL}>Moodle presentation</p>
          <h2 className="mt-2 font-serif text-2xl text-[var(--kr-ink)]">Walk the course path</h2>
          <p className="mt-2 max-w-3xl text-sm text-[var(--kr-ink-secondary)]">
            Six steps from adding Uncertain Systems in Moodle to the class results. You do not log in
            on this page. Open it, follow the steps, and jump to the canvas or the results when you
            want to show them.
          </p>
          <p className="mt-2 max-w-3xl text-sm text-[var(--kr-ink-muted)]">
            The Moodle LMS itself is a separate hosted app. This Uncertain Systems demo cannot change
            that login screen or its seed.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={PUBLIC_DEMO_MOODLE_PATH}
              className="inline-flex h-10 items-center border border-[var(--kr-ink)] bg-[var(--kr-ink)] px-4 text-sm text-[var(--kr-accent-fg)]"
              data-demo-hub-moodle-walk=""
            >
              Open Moodle walkthrough
            </a>
            <a
              href={HOSTED_MOODLE_LMS_HREF}
              className="inline-flex h-10 items-center border border-[var(--kr-border-strong)] px-4 text-sm text-[var(--kr-ink)]"
              data-demo-hub-moodle-lms=""
            >
              Hosted Moodle LMS
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
