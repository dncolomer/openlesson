"use client";

import { useTerms } from "@/components/audience/audience-provider";
import type { LtiLearnerSession, LtiLearnerTimelinePoint } from "@/lib/lti/activity-cohort";
import { formatStudioHighDimDistance } from "@/lib/regions/knowledge-region-view";

function formatWhen(value: string | null): string {
  if (!value) return "—";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return "—";
  return new Date(ms).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

function formatDistance(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return formatStudioHighDimDistance(value);
}

function sparkPath(points: readonly LtiLearnerTimelinePoint[]): string {
  const scored = points.filter(
    (row) => typeof row.unsysDistance === "number" && Number.isFinite(row.unsysDistance),
  );
  if (scored.length < 2) return "";
  const values = scored.map((row) => row.unsysDistance as number);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 220;
      const y = 48 - ((value - min) / span) * 40;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function LtiLearnerDrilldown({
  displayName,
  sessions,
  timeline,
  deliveryNote,
}: {
  displayName: string;
  sessions: readonly LtiLearnerSession[];
  timeline: readonly LtiLearnerTimelinePoint[];
  deliveryNote?: string | null;
}) {
  const terms = useTerms();
  const path = sparkPath(timeline);
  return (
    <section className="kr-card mt-4 p-4" data-lti-learner-drilldown="">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]">
        {terms.selectedUser}
      </p>
      <h3 className="mt-1 text-base font-semibold text-[var(--kr-ink)]">{displayName}</h3>
      {deliveryNote ? (
        <p className="mt-2 text-sm text-[var(--kr-ink)]" data-delivery-note="">
          {deliveryNote}
        </p>
      ) : null}
      <p className="mt-1 text-xs text-[var(--kr-ink-secondary)]">
        Sessions and distance to the Uncertain Systems reference over time.
      </p>

      {path ? (
        <svg
          className="mt-3 w-full max-w-sm"
          viewBox="0 0 220 56"
          role="img"
          aria-label={`Distance over time for ${displayName}`}
          data-lti-learner-distance-spark=""
        >
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      ) : (
        <p className="mt-3 text-xs text-[var(--kr-ink-muted)]">
          Not enough observations yet to plot distance over time.
        </p>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <h4 className="text-xs font-medium text-[var(--kr-ink)]">Sessions</h4>
          {sessions.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">No sessions recorded yet.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {sessions.map((session) => (
                <li key={session.id} className="text-[var(--kr-ink-secondary)]">
                  {formatWhen(session.startedAt || session.createdAt)}
                  {session.endedAt ? ` → ${formatWhen(session.endedAt)}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h4 className="text-xs font-medium text-[var(--kr-ink)]">Distance over time</h4>
          {timeline.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">No distances yet.</p>
          ) : (
            <ol className="mt-2 space-y-1.5 text-xs">
              {timeline.map((row) => (
                <li key={`${row.at}:${row.unsysDistance}`} className="flex justify-between gap-3">
                  <span className="text-[var(--kr-ink-muted)]">{formatWhen(row.at)}</span>
                  <span className="font-mono tabular-nums text-[var(--kr-ink)]">
                    {formatDistance(row.unsysDistance)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
