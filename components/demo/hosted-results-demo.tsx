"use client";

import type { ReactNode } from "react";
import {
  PUBLIC_DEMO_HUB_PATH,
  PUBLIC_DEMO_WORK_PATH,
} from "@/lib/demo/demo-hub";
import { RESULTS_DEMO_PROTOCOL_NAME } from "@/lib/demo/hosted-results-demo";
import { useHostedAppearance } from "@/components/hosted-appearance-shell";
import type { HostedResultsDoor } from "@/lib/lti/session";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";

export function HostedResultsDemoChrome({
  door,
  personId,
  children,
}: {
  door: HostedResultsDoor;
  personId?: string | null;
  children?: ReactNode;
}) {
  const { appearance } = useHostedAppearance();
  return (
    <div
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-region-theme={appearance}
      data-hosted-results-demo=""
      data-hosted-results-demo-door={door}
      data-hosted-results-demo-view={personId ? "person" : "group"}
    >
      <div className="border-b border-[var(--kr-border)] bg-[var(--kr-surface)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className={LABEL}>Uncertain Systems · Demo data</p>
            <p className="mt-1 max-w-3xl text-sm text-[var(--kr-ink-secondary)]">
              Labelled simulated group for {RESULTS_DEMO_PROTOCOL_NAME}. This route does not use a
              launch cookie and does not read or write production data.
            </p>
          </div>
          <nav className="flex flex-wrap gap-2" aria-label="Demo links" data-hosted-results-demo-nav="">
            <a
              href={PUBLIC_DEMO_HUB_PATH}
              className="inline-flex h-9 items-center px-2 text-sm text-[var(--kr-ink-secondary)] underline-offset-2 hover:underline"
            >
              Demo home
            </a>
            <a
              href={PUBLIC_DEMO_WORK_PATH}
              className="inline-flex h-9 items-center px-2 text-sm text-[var(--kr-ink-secondary)] underline-offset-2 hover:underline"
            >
              Canvas
            </a>
          </nav>
        </div>
      </div>
      {children}
    </div>
  );
}
