"use client";

import { useId, useMemo, useState } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import { HostedResultsChrome } from "@/components/lti/hosted-results-chrome";
import { HostedResultsSimulations } from "@/components/lti/hosted-results-simulations";
import { ThreeReadingsView } from "@/components/readings/three-readings-view";
import type { LtiActivityResultsModel } from "@/lib/lti/activity-results";
import { RESULTS_DEMO_TOKEN } from "@/lib/demo/hosted-results-demo";
import { overlayDemoJourneyReadings } from "@/lib/demo/lms-journey";
import { PersonRunsView } from "@/components/readings/person-runs-view";
import { PersonSwitcher } from "@/components/readings/person-switcher";
import { presentThreeReadingsFromLti } from "@/lib/readings/three-readings";
import type { LtiActivityPersonResultsModel } from "@/lib/lti/activity-results";

const LABEL = "font-mono text-[10px] uppercase tracking-[2px] text-[var(--lti-subtle)]";
const CARD = "console-copy rounded-none p-5 sm:p-6";

function EditActivityToolbarButton({
  activityId,
  publicToken,
}: {
  activityId?: string | null;
  publicToken?: string | null;
}) {
  const terms = useTerms();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function openEditor() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/editor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          activity_id: activityId || undefined,
          public_token: publicToken || undefined,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error?.message || "Could not open the editor");
      const nextUrl = String(payload.url || "").trim();
      if (!nextUrl) throw new Error("Could not open the editor");
      window.location.assign(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the editor");
      setBusy(false);
    }
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        className="kr-control-btn inline-flex h-8 items-center px-2.5 text-xs font-medium"
        data-hosted-results-edit=""
        disabled={busy}
        onClick={() => void openEditor()}
      >
        {busy ? "Opening…" : terms.editActivity}
      </button>
      {error ? <span className="text-xs text-[var(--kr-warn)]">{error}</span> : null}
    </span>
  );
}

function formatWhen(value: string | null): string {
  if (!value) return "Not yet";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return "Not yet";
  return new Date(ms).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

export function LtiActivityResultsForbidden() {
  const terms = useTerms();
  return (
    <main className="min-h-screen px-6 py-10" data-lti-activity-results-forbidden="">
      <div className="mx-auto max-w-2xl">
        <p className={LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">{terms.resultsForbiddenTitle}</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">{terms.resultsForbiddenBody}</p>
      </div>
    </main>
  );
}

export function LtiActivityResultsMissing({ message }: { message: string }) {
  return (
    <main className="min-h-screen px-6 py-10" data-lti-activity-results-missing="">
      <div className="mx-auto max-w-2xl">
        <p className={LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">Activity not found</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">{message}</p>
      </div>
    </main>
  );
}

export function LtiActivityResultsView({
  model,
}: {
  model: LtiActivityResultsModel;
  initialTab?: string;
}) {
  const terms = useTerms();
  const titleId = useId();
  const [showSimulated, setShowSimulated] = useState(true);
  const isDemo = model.publicToken === RESULTS_DEMO_TOKEN;
  const hasSimulated = model.learners.some((row) => row.origin === "simulated");
  const visibleModel = useMemo(() => {
    if (showSimulated) return model;
    return {
      ...model,
      learners: model.learners.filter((row) => row.origin !== "simulated"),
    };
  }, [model, showSimulated]);
  const readings = useMemo(() => {
    const live = overlayDemoJourneyReadings(
      visibleModel.publicToken,
      presentThreeReadingsFromLti(visibleModel),
    );
    if (visibleModel.publicToken !== RESULTS_DEMO_TOKEN) return live;
    return {
      ...live,
      simulated: true,
      subtitle: live.subtitle || "Demo data. Labelled simulated group.",
    };
  }, [visibleModel]);
  const personId =
    model.learners.find((row) => row.lmsUserId && row.origin !== "simulated")?.lmsUserId ||
    model.learners.find((row) => row.lmsUserId)?.lmsUserId ||
    "";

  return (
    <main
      className="min-h-screen"
      data-lti-activity-results=""
      data-lti-teacher-results=""
    >
      <HostedResultsChrome
        door={model.door ?? "lti"}
        view="group"
        protocolName={model.protocolName}
        publicToken={model.publicToken}
        resultsBasePath={model.resultsBasePath}
        orgActivities={model.orgActivities}
        personId={personId}
        previewHref={model.previewHref}
        problemVersions={model.problemVersions}
        selectedVersion={model.selectedVersion}
        latestVersion={model.latestVersion}
        toolbarExtra={
          <>
            {model.canEdit && (model.activityId || model.publicToken) ? (
              <EditActivityToolbarButton
                activityId={model.activityId}
                publicToken={model.publicToken}
              />
            ) : null}
            {!isDemo && model.publicToken ? (
              <HostedResultsSimulations
                token={model.publicToken}
                showSimulated={showSimulated}
                onShowSimulatedChange={setShowSimulated}
                hasSimulated={hasSimulated}
              />
            ) : null}
          </>
        }
      >
        <div className="min-h-0 flex-1">
          {hasSimulated && showSimulated ? (
            <p
              className="mb-3 text-xs text-[var(--kr-ink-muted)]"
              data-hosted-results-simulations-included=""
            >
              Includes simulated runs
            </p>
          ) : null}
          <ThreeReadingsView model={readings} />
        </div>

        {(model.commandInvocations?.length ?? 0) > 0 ? (
          <section className={`${CARD} mt-6`} data-lti-command-review="" aria-labelledby={titleId}>
            <p className={LABEL}>Command submissions</p>
            <h2 id={titleId} className="mt-2 text-lg">{terms.commandReviewHeading}</h2>
            <p className="mt-1 text-sm text-[var(--lti-muted)]">
              These values are a private session record. They are not part of the embeddings path.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead>
                  <tr className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
                    <th className="py-2 pr-3">When</th>
                    <th className="py-2 pr-3">{terms.userColumn}</th>
                    <th className="py-2 pr-3">Command</th>
                    <th className="py-2 pr-3">Inputs</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {model.commandInvocations!.map((row) => (
                    <tr key={row.invocation_id} className="border-t border-[var(--lti-subtle)]/30">
                      <td className="py-2 pr-3 align-top">{formatWhen(row.server_time)}</td>
                      <td className="py-2 pr-3 align-top">{row.actor_label}</td>
                      <td className="py-2 pr-3 align-top">{row.command_label}</td>
                      <td className="py-2 pr-3 align-top">
                        {row.inputs
                          .map((field) => `${field.label}: ${JSON.stringify(field.value)}`)
                          .join("; ")}
                      </td>
                      <td className="py-2 align-top">{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </HostedResultsChrome>
    </main>
  );
}

export function LtiActivityPersonResultsView({
  model,
}: {
  model: LtiActivityPersonResultsModel;
}) {
  return (
    <main
      className="min-h-screen"
      data-lti-activity-person-results=""
      data-hosted-person-results=""
    >
      <HostedResultsChrome
        door={model.door}
        view="person"
        protocolName={model.protocolName}
        publicToken={model.publicToken}
        resultsBasePath={model.resultsBasePath}
        orgActivities={model.orgActivities}
        personId={model.externalUserId}
        previewHref={model.previewHref}
        problemVersions={model.problemVersions}
        selectedVersion={model.selectedVersion}
        latestVersion={model.latestVersion}
        heading={model.displayName}
        extra={
          model.people.length > 0 ? (
            <PersonSwitcher
              people={model.people}
              currentId={model.externalUserId}
              resultsBasePath={model.resultsBasePath}
            />
          ) : null
        }
      >
        <div className="min-h-0 flex-1">
          <PersonRunsView
            displayName={model.displayName}
            runs={model.runs}
            skillsModel={model.skillsModel}
          />
        </div>
      </HostedResultsChrome>
    </main>
  );
}
