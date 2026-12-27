"use client";

import {
  HOSTED_MOODLE_LMS_HREF,
  PUBLIC_DEMO_EMBEDDINGS_DECK_PATH,
  PUBLIC_DEMO_RESULTS_PATH,
  PUBLIC_DEMO_WORK_PATH,
} from "@/lib/demo/demo-hub";
import { LMS_DEMO_CATALOG_PROBLEM } from "@/lib/demo/lms-journey";
import {
  DemoHubCanvasFigure,
  DemoHubEmbeddingsFigure,
  DemoHubLmsMarks,
  DemoHubResultsFigure,
} from "@/components/demo/demo-hub-figures";
import { HostedAppearanceToggle, useHostedAppearance } from "@/components/hosted-appearance-shell";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";
const CARD = "kr-card min-w-0 rounded-none p-5 sm:p-6 lg:p-8";
const LAUNCH_CARD =
  "kr-card min-w-0 overflow-hidden rounded-none p-0 hover:border-[var(--kr-border-strong)]";
const LAUNCH_BODY = "p-5 sm:p-6 lg:p-8";

export function DemoHub() {
  const { appearance } = useHostedAppearance();
  return (
    <main
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-region-theme={appearance}
      data-demo-hub=""
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:gap-10 lg:px-8 lg:py-20">
        <header className="flex items-start justify-between gap-4 sm:gap-6">
          <div className="min-w-0 max-w-3xl">
            <p className={LABEL}>Uncertain Systems · Demo data</p>
            <h1 className="mt-2 font-serif text-4xl text-[var(--kr-ink)] sm:text-5xl">Demo</h1>
            <p className="mt-3 text-base text-[var(--kr-ink-secondary)]">
              One place to show the product in a presentation. Labelled simulated group. No launch
              cookie. No production read or write.
            </p>
          </div>
          <HostedAppearanceToggle className="hosted-appearance-toggle shrink-0" inline />
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6">
          <a
            href={PUBLIC_DEMO_WORK_PATH}
            className={`${LAUNCH_CARD} block`}
            data-demo-hub-launch-canvas=""
          >
            <DemoHubCanvasFigure />
            <div className={LAUNCH_BODY}>
              <p className={LABEL}>1</p>
              <h2 className="mt-3 font-serif text-xl text-[var(--kr-ink)] sm:text-2xl">
                Open the canvas
              </h2>
              <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
                {LMS_DEMO_CATALOG_PROBLEM.name}. Work the problem on the board the same way a learner
                does.
              </p>
              <p className="mt-6 text-sm text-[var(--kr-ink)]">Launch canvas</p>
            </div>
          </a>
          <a
            href={PUBLIC_DEMO_RESULTS_PATH}
            className={`${LAUNCH_CARD} block`}
            data-demo-hub-launch-results=""
          >
            <DemoHubResultsFigure />
            <div className={LAUNCH_BODY}>
              <p className={LABEL}>2</p>
              <h2 className="mt-3 font-serif text-xl text-[var(--kr-ink)] sm:text-2xl">
                Open group results
              </h2>
              <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
                Four readings with visuals: Reference Proximity, Mental Model Maturity, AI use, and
                the Skills Model. See how many people sit in each type.
              </p>
              <p className="mt-6 text-sm text-[var(--kr-ink)]">Launch results</p>
            </div>
          </a>
          <a
            href={PUBLIC_DEMO_EMBEDDINGS_DECK_PATH}
            className={`${LAUNCH_CARD} block`}
            data-demo-hub-launch-embeddings=""
            target="_blank"
            rel="noopener noreferrer"
          >
            <DemoHubEmbeddingsFigure />
            <div className={LAUNCH_BODY}>
              <p className={LABEL}>3</p>
              <h2 className="mt-3 font-serif text-xl text-[var(--kr-ink)] sm:text-2xl">
                Embeddings Space Intro
              </h2>
              <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
                How proof-of-work paths sit in an embeddings space. See a path relative to a
                reference and the rest of the group.
              </p>
              <p className="mt-6 text-sm text-[var(--kr-ink)]">Open deck</p>
            </div>
          </a>
        </div>

        <section className={CARD} data-demo-hub-moodle="">
          <p className={LABEL}>LMS presentation</p>
          <h2 className="mt-2 font-serif text-xl text-[var(--kr-ink)] sm:text-2xl">
            LMS end-to-end demo
          </h2>
          <DemoHubLmsMarks />
          <p className="mt-5 max-w-4xl text-sm text-[var(--kr-ink-secondary)]">
            Six steps from adding Uncertain Systems in Moodle to the group results. You do not log in
            on this page. Open the hosted Moodle LMS, then jump to the canvas or the results when you
            want to show them.
          </p>
          <p className="mt-2 max-w-4xl text-sm text-[var(--kr-ink-muted)]">
            The Moodle LMS itself is a separate hosted app. This Uncertain Systems demo cannot change
            that login screen or its seed.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={HOSTED_MOODLE_LMS_HREF}
              className="inline-flex h-10 w-full items-center justify-center border border-[var(--kr-ink)] bg-[var(--kr-ink)] px-4 text-sm text-[var(--kr-accent-fg)] sm:w-auto"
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
