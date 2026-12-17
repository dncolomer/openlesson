"use client";

import type { ReactNode } from "react";
import { PUBLIC_DEMO_HUB_PATH, PUBLIC_DEMO_WORK_PATH } from "@/lib/demo/demo-hub";
import {
  demoResultsGroupPath,
  demoResultsPeople,
  demoResultsPersonPath,
  RESULTS_DEMO_FEATURED_PERSON,
  RESULTS_DEMO_PROTOCOL_NAME,
} from "@/lib/demo/hosted-results-demo";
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
  const people = demoResultsPeople();
  const views = [
    { href: demoResultsGroupPath("lti"), label: "LTI group", on: door === "lti" && !personId },
    {
      href: demoResultsPersonPath("lti", personId || RESULTS_DEMO_FEATURED_PERSON),
      label: "LTI person",
      on: door === "lti" && Boolean(personId),
    },
    {
      href: demoResultsGroupPath("signed"),
      label: "Non-LTI group",
      on: door === "signed" && !personId,
    },
    {
      href: demoResultsPersonPath("signed", personId || RESULTS_DEMO_FEATURED_PERSON),
      label: "Non-LTI person",
      on: door === "signed" && Boolean(personId),
    },
  ];
  return (
    <div
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-hosted-results-demo=""
      data-hosted-results-demo-door={door}
      data-hosted-results-demo-view={personId ? "person" : "group"}
    >
      <header className="border-b border-[var(--kr-border)] bg-[var(--kr-surface)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className={LABEL}>Uncertain Systems · Demo data</p>
            <h1 className="mt-1 font-serif text-2xl text-[var(--kr-ink)]">Hosted results demo</h1>
            <p className="mt-1 max-w-3xl text-sm text-[var(--kr-ink-secondary)]">
              Labelled simulated group for {RESULTS_DEMO_PROTOCOL_NAME}. This route does not use a
              launch cookie and does not read or write production data. Use it to walk a prospect
              through the group view and one person&apos;s runs.
            </p>
          </div>
          <nav className="flex flex-wrap gap-2" aria-label="Demo views" data-hosted-results-demo-nav="">
            {views.map((view) => (
              <a
                key={view.label}
                href={view.href}
                data-hosted-results-demo-link={view.label}
                aria-current={view.on ? "page" : undefined}
                className={`inline-flex h-9 items-center rounded-none border px-3 text-sm ${
                  view.on
                    ? "border-[var(--kr-ink)] bg-[var(--kr-ink)] text-[var(--kr-accent-fg)]"
                    : "border-[var(--kr-border-strong)] text-[var(--kr-ink)]"
                }`}
              >
                {view.label}
              </a>
            ))}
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
          {personId ? (
            <p className="text-xs text-[var(--kr-ink-muted)]">
              Other people:{" "}
              {people.map((person, index) => (
                <span key={person.id}>
                  {index > 0 ? " · " : null}
                  <a
                    className={
                      person.id === personId
                        ? "text-[var(--kr-ink)] underline"
                        : "text-[var(--kr-ink-secondary)] underline-offset-2 hover:underline"
                    }
                    href={demoResultsPersonPath(door, person.id)}
                    data-hosted-results-demo-person={person.id}
                  >
                    {person.displayName}
                  </a>
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </header>
      {children}
    </div>
  );
}
