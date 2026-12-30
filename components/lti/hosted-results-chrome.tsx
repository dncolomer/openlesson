"use client";

import type { ReactNode } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import { HostedAppearanceToggle, useHostedAppearance } from "@/components/hosted-appearance-shell";
import { LaunchReturnButton } from "@/components/launch/launch-return-button";
import type { HostedResultsActivityOption } from "@/lib/lti/hosted-results-activities";
import { hostedResultsGroupPath, type HostedResultsDoor } from "@/lib/lti/session";

function versionHref(basePath: string | undefined, version: number | "all"): string {
  const base = String(basePath || "").trim();
  if (!base) return "?version=all";
  const url = base.includes("?") ? `${base}&` : `${base}?`;
  return `${url}version=${encodeURIComponent(String(version))}`;
}

function VersionControl({
  versions,
  selected,
  latest,
  resultsBasePath,
}: {
  versions: readonly number[];
  selected: number | "all";
  latest: number | null;
  resultsBasePath?: string;
}) {
  if (!versions.length && latest == null) return null;
  const current = selected === "all" ? "all" : String(selected);
  return (
    <label className="mt-1 block min-w-0 max-w-full">
      <span className="sr-only">Problem version</span>
      <select
        className="kr-select h-9 w-full max-w-[min(100%,14rem)] px-2 text-sm"
        data-hosted-results-version-switch=""
        defaultValue={current}
        aria-label="Problem version"
        onChange={(event) => {
          const value = String(event.target.value || "").trim();
          window.location.assign(versionHref(resultsBasePath, value === "all" ? "all" : Number(value)));
        }}
      >
        {versions.map((version) => (
          <option key={version} value={String(version)}>
            Version {version}
            {latest === version ? " (latest)" : ""}
          </option>
        ))}
        <option value="all">All versions</option>
      </select>
    </label>
  );
}

function firstPersonHref(
  resultsBasePath: string | undefined,
  personId: string | undefined,
): string | null {
  const base = String(resultsBasePath || "").trim();
  const id = String(personId || "").trim();
  if (!base || !id) return null;
  return `${base.replace(/\/$/, "")}/people/${encodeURIComponent(id)}`;
}

function ActivityControl({
  door,
  protocolName,
  publicToken,
  orgActivities,
}: {
  door: HostedResultsDoor;
  protocolName: string;
  publicToken: string;
  orgActivities: readonly HostedResultsActivityOption[];
}) {
  const current = String(publicToken || "").trim();
  const activities =
    door === "signed" && orgActivities.length > 0
      ? orgActivities
      : current
        ? [{ token: current, name: protocolName }]
        : [];

  if (door !== "signed" || activities.length <= 1) {
    return protocolName ? (
      <p className="mt-0.5 min-w-0 max-w-full truncate text-sm text-[var(--kr-ink-secondary)]">
        {protocolName}
      </p>
    ) : null;
  }

  return (
    <label className="mt-1 block min-w-0 max-w-full">
      <span className="sr-only">Activity</span>
      <select
        className="kr-select h-9 w-full max-w-[min(100%,22rem)] px-2 text-sm"
        data-hosted-results-activity-switch=""
        defaultValue={current}
        aria-label="Activity"
        onChange={(event) => {
          const token = String(event.target.value || "").trim();
          if (!token || token === current) return;
          window.location.assign(hostedResultsGroupPath(token, "signed"));
        }}
      >
        {activities.map((activity) => (
          <option key={activity.token} value={activity.token}>
            {activity.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function HostedResultsChrome({
  door,
  view,
  protocolName,
  publicToken,
  resultsBasePath,
  orgActivities,
  personId,
  previewHref,
  heading,
  extra,
  toolbarExtra,
  problemVersions,
  selectedVersion,
  latestVersion,
  children,
}: {
  door: HostedResultsDoor;
  view: "group" | "person";
  protocolName: string;
  publicToken?: string | null;
  resultsBasePath?: string;
  orgActivities?: readonly HostedResultsActivityOption[];
  personId?: string | null;
  previewHref?: string | null;
  heading?: string;
  extra?: ReactNode;
  toolbarExtra?: ReactNode;
  problemVersions?: readonly number[];
  selectedVersion?: number | "all";
  latestVersion?: number | null;
  children?: ReactNode;
}) {
  const terms = useTerms();
  const { appearance: theme } = useHostedAppearance();
  const token = String(publicToken || "").trim();
  const groupHref = String(resultsBasePath || "").trim();
  const personHref = firstPersonHref(groupHref, personId || undefined);
  const title = heading || "Readings";

  return (
    <div
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-region-theme={theme}
      data-hosted-results-chrome=""
      data-hosted-results-door={door}
      data-hosted-results-view={view}
    >
      <header className="border-b border-[var(--kr-border)] bg-[var(--kr-surface)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 sm:px-6">
          <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="h-6 w-[3px] shrink-0 rounded-full bg-[var(--kr-gold)]"
                aria-hidden
              />
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
                  Uncertain Systems
                </p>
                <h1 className="min-w-0 max-w-full whitespace-normal break-words text-base font-semibold leading-tight text-[var(--kr-ink)] sm:text-[17px]">
                  {title}
                </h1>
                <ActivityControl
                  door={door}
                  protocolName={protocolName}
                  publicToken={token}
                  orgActivities={orgActivities ?? []}
                />
                <VersionControl
                  versions={problemVersions ?? []}
                  selected={selectedVersion ?? latestVersion ?? "all"}
                  latest={latestVersion ?? null}
                  resultsBasePath={resultsBasePath}
                />
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {groupHref ? (
                <nav
                  className="kr-seg-track inline-flex items-center p-0.5"
                  aria-label="Results views"
                  data-hosted-results-view-nav=""
                >
                  <a
                    href={groupHref}
                    aria-current={view === "group" ? "page" : undefined}
                    data-hosted-results-view-link="Group"
                    className={`kr-seg-btn inline-flex h-8 items-center px-2.5 text-xs font-medium ${
                      view === "group" ? "bg-[var(--kr-accent)] text-[var(--kr-accent-fg)]" : ""
                    }`}
                  >
                    Group
                  </a>
                  {personHref ? (
                    <a
                      href={personHref}
                      aria-current={view === "person" ? "page" : undefined}
                      data-hosted-results-view-link="Person"
                      data-hosted-results-open-person={personId || undefined}
                      data-hosted-results-person-switch=""
                      className={`kr-seg-btn inline-flex h-8 items-center px-2.5 text-xs font-medium ${
                        view === "person" ? "bg-[var(--kr-accent)] text-[var(--kr-accent-fg)]" : ""
                      }`}
                    >
                      Person
                    </a>
                  ) : null}
                </nav>
              ) : null}
              {previewHref ? (
                <a
                  className="kr-control-btn inline-flex h-8 items-center px-2.5 text-xs font-medium"
                  href={previewHref}
                >
                  {terms.previewAsUser}
                </a>
              ) : null}
              {toolbarExtra}
              <LaunchReturnButton
                mode="leave"
                className="kr-control-btn inline-flex h-8 items-center px-2.5 text-xs font-medium"
              />
              <HostedAppearanceToggle
                className="hosted-appearance-toggle kr-seg-track"
                inline
              />
            </div>
          </div>
          {extra ? <div className="pb-3">{extra}</div> : null}
        </div>
      </header>
      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5">
        {children}
      </div>
    </div>
  );
}
