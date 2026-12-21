"use client";

import { useEffect, useMemo, useState } from "react";
import { errorMessageFromBody } from "@/lib/api-error-envelope";
import {
  clampResultsSimulationSamples,
  interpretResultsSimulationJob,
  parseResultsSimulationArchetypeIds,
  RESULTS_SIMULATION_AI_USE_SAMPLES,
  RESULTS_SIMULATION_ARCHETYPES,
  RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS,
  RESULTS_SIMULATION_DEFAULT_SAMPLES,
  RESULTS_SIMULATION_SAMPLE_CHOICES,
  resultsSimulationJobsPath,
  resultsSimulationPath,
  resultsSimulationRunTotal,
  type ResultsSimulationSampleChoice,
} from "@/lib/lti/results-simulation";

const POLL_MS = 2000;

function toggleId(current: readonly string[], id: string): string[] {
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  return next.length ? next : [...current];
}

export function HostedResultsSimulations({
  token,
  showSimulated,
  onShowSimulatedChange,
  hasSimulated,
}: {
  token: string;
  showSimulated: boolean;
  onShowSimulatedChange: (next: boolean) => void;
  hasSimulated: boolean;
}) {
  const publicToken = String(token || "").trim();
  const [open, setOpen] = useState(false);
  const [archetypes, setArchetypes] = useState<string[]>([...RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS]);
  const [samples, setSamples] = useState<ResultsSimulationSampleChoice>(
    RESULTS_SIMULATION_DEFAULT_SAMPLES,
  );
  const [aiUse, setAiUse] = useState(false);
  const [includeHuman, setIncludeHuman] = useState(true);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState("");
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);

  const plannedTotal = useMemo(
    () =>
      resultsSimulationRunTotal({
        archetypeCount: archetypes.length,
        samplesPerStrategy: samples,
        aiUse,
      }),
    [archetypes.length, samples, aiUse],
  );

  useEffect(() => {
    if (!publicToken || !jobId) return;
    let cancelled = false;
    let timer = 0;

    async function poll() {
      const path = `${resultsSimulationJobsPath(publicToken)}/${encodeURIComponent(jobId)}`;
      try {
        const response = await fetch(path, { method: "GET" });
        const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
        if (cancelled) return;
        const interpreted = interpretResultsSimulationJob(payload);
        setDone(interpreted.done);
        setTotal(interpreted.total);
        setStatus(interpreted.status);
        if (interpreted.phase === "failed") {
          setError(interpreted.error || "Simulation failed");
          setBusy(false);
          return;
        }
        if (interpreted.phase === "done") {
          if (interpreted.followUpJobId && interpreted.followUpJobId !== jobId) {
            setJobId(interpreted.followUpJobId);
            return;
          }
          setBusy(false);
          window.location.reload();
          return;
        }
        await fetch(`${path}/tick`, { method: "POST" }).catch(() => null);
        timer = window.setTimeout(poll, POLL_MS);
      } catch {
        if (cancelled) return;
        timer = window.setTimeout(poll, POLL_MS);
      }
    }

    void poll();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [jobId, publicToken]);

  if (!publicToken) return null;

  async function start() {
    setBusy(true);
    setError("");
    setStatus("queued");
    setDone(0);
    setTotal(plannedTotal);
    const response = await fetch(resultsSimulationPath(publicToken), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        archetypes: parseResultsSimulationArchetypeIds(archetypes),
        samples_per_strategy: clampResultsSimulationSamples(samples),
        ai_use: aiUse,
        include_human_data: includeHuman,
        label: label.trim(),
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      setBusy(false);
      setError(errorMessageFromBody(payload, "Could not start simulation"));
      return;
    }
    const interpreted = interpretResultsSimulationJob(payload);
    setJobId(interpreted.jobId);
    setDone(interpreted.done);
    setTotal(interpreted.total || plannedTotal);
    setStatus(interpreted.status);
  }

  return (
    <div data-hosted-results-simulations="">
      <div className="flex flex-wrap items-center gap-2">
        {hasSimulated ? (
          <label className="inline-flex h-8 items-center gap-2 text-xs text-[var(--kr-ink-secondary)]">
            <input
              type="checkbox"
              checked={showSimulated}
              onChange={(event) => onShowSimulatedChange(event.target.checked)}
              data-hosted-results-simulations-overlay=""
            />
            Show simulated runs
          </label>
        ) : null}
        <button
          type="button"
          className="kr-control-btn inline-flex h-8 items-center px-2.5 text-xs font-medium"
          data-hosted-results-simulations-open=""
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          Simulations
        </button>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-40"
          data-hosted-results-simulations-drawer=""
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close simulations"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-[var(--kr-border)] bg-[var(--kr-surface)] p-5 text-[var(--kr-ink)] shadow-[var(--kr-shadow)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
                  Uncertain Systems
                </p>
                <h2 className="mt-1 text-base font-semibold">Simulations</h2>
                <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
                  Add simulated group runs beside real participants.
                </p>
              </div>
              <button
                type="button"
                className="kr-control-btn inline-flex h-8 items-center px-2.5 text-xs"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
              <p className="text-xs font-medium text-[var(--kr-ink)]">Archetypes</p>
              <button
                type="button"
                className="mt-2 text-xs text-[var(--kr-ink-secondary)] underline-offset-2 hover:underline"
                data-hosted-results-simulations-default=""
                onClick={() => setArchetypes([...RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS])}
              >
                Default mix
              </button>
              <div className="mt-2 flex flex-wrap gap-2">
                {RESULTS_SIMULATION_ARCHETYPES.map((row) => {
                  const on = archetypes.includes(row.id);
                  return (
                    <button
                      key={row.id}
                      type="button"
                      aria-pressed={on}
                      data-hosted-results-simulations-archetype={row.id}
                      className={`kr-seg-btn inline-flex h-8 items-center px-2.5 text-xs font-medium ${
                        on ? "bg-[var(--kr-accent)] text-[var(--kr-accent-fg)]" : ""
                      }`}
                      onClick={() => setArchetypes(toggleId(archetypes, row.id))}
                    >
                      {row.name}
                    </button>
                  );
                })}
              </div>

              <p className="mt-5 text-xs font-medium text-[var(--kr-ink)]">Runs per archetype</p>
              <div className="kr-seg-track mt-2 inline-flex items-center p-0.5">
                {RESULTS_SIMULATION_SAMPLE_CHOICES.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    aria-pressed={samples === choice}
                    className={`kr-seg-btn inline-flex h-8 min-w-8 items-center justify-center px-2.5 text-xs font-medium ${
                      samples === choice ? "bg-[var(--kr-accent)] text-[var(--kr-accent-fg)]" : ""
                    }`}
                    onClick={() => setSamples(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-[var(--kr-ink-muted)]" data-hosted-results-simulations-total="">
                {plannedTotal} runs
              </p>

              <label className="mt-5 flex items-start gap-2 text-sm text-[var(--kr-ink)]">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={aiUse}
                  onChange={(event) => setAiUse(event.target.checked)}
                  data-hosted-results-simulations-ai-use=""
                />
                <span>
                  Include AI-use baselines
                  <span className="mt-0.5 block text-xs text-[var(--kr-ink-muted)]">
                    {RESULTS_SIMULATION_AI_USE_SAMPLES} runs each
                  </span>
                </span>
              </label>

              <label className="mt-4 flex items-start gap-2 text-sm text-[var(--kr-ink)]">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={includeHuman}
                  onChange={(event) => setIncludeHuman(event.target.checked)}
                  data-hosted-results-simulations-human=""
                />
                <span>Compare with real participants</span>
              </label>

              <label className="mt-4 block text-sm text-[var(--kr-ink)]">
                Run label
                <input
                  type="text"
                  value={label}
                  maxLength={80}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="Optional"
                  className="kr-select mt-1 h-9 w-full px-2 text-sm"
                  data-hosted-results-simulations-label=""
                />
              </label>

              {status || busy ? (
                <p className="mt-5 text-sm text-[var(--kr-ink-secondary)]" data-hosted-results-simulations-progress="">
                  {status === "failed" ? "Stopped" : "Running"} {done} / {total || plannedTotal}
                  {status ? ` · ${status}` : ""}
                </p>
              ) : null}
              {error ? (
                <p className="mt-2 text-sm text-[var(--kr-warn)]" data-hosted-results-simulations-error="">
                  {error}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              className="kr-control-btn mt-4 inline-flex h-10 items-center justify-center px-3 text-sm font-medium"
              disabled={busy || archetypes.length === 0}
              data-hosted-results-simulations-start=""
              onClick={() => void start()}
            >
              {busy ? "Running" : "Start"}
            </button>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
