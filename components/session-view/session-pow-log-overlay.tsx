"use client";

import { getPowModel, powModelDisplayName } from "@/lib/pow-models";
import { ILE_SESSION_CHROME_ABOVE_WORK_Z_CLASS } from "@/lib/session-chrome";
import { formatSessionPowLogLine } from "@/lib/session-pow-log";
import { useSessionDeveloperHud } from "@/components/session-view/session-policy-context";

function clockLabel(at: number): string {
  return new Date(at).toLocaleTimeString("en-GB", { hour12: false });
}

/** Transparent catalog-driven PoW stream. Pointers pass through to the board. */
export function SessionPowLogOverlay() {
  const hud = useSessionDeveloperHud();
  if (!hud.enabled) return null;

  const model = getPowModel(hud.modelId);
  const modelTitle = powModelDisplayName(model);
  const newestFirst = hud.entries.slice().reverse();
  const totalCount = Object.values(hud.counts).reduce((sum, n) => sum + n, 0);

  return (
    <div
      data-session-pow-log=""
      data-session-pow-log-model={model.id}
      className={`pointer-events-none absolute right-2 top-2 ${ILE_SESSION_CHROME_ABOVE_WORK_Z_CLASS} max-h-[min(64vh,30rem)] w-[min(26rem,48vw)] overflow-hidden rounded-md bg-black/55 px-2.5 py-2 font-mono text-[10px] leading-snug text-white backdrop-blur-[2px] [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]`}
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-2 border-b border-white/10 pb-1">
        <div className="min-w-0 truncate">
          <span className="text-[10px] font-semibold tracking-wide text-white/95">
            {modelTitle}
          </span>
          <span className="ml-1.5 text-[9px] text-white/50">{model.id}</span>
        </div>
        <span className="shrink-0 text-[9px] text-white/50">{totalCount}</span>
      </div>

      <div
        data-session-pow-log-catalog=""
        className="mb-1.5 flex flex-wrap gap-x-1.5 gap-y-0.5 border-b border-white/10 pb-1.5"
      >
        {model.actions.map((spec) => {
          const count = hud.counts[spec.id] ?? 0;
          return (
            <span
              key={spec.id}
              data-session-pow-catalog-action={spec.id}
              title={spec.label}
              className={
                count > 0
                  ? "text-[9px] text-emerald-300/95"
                  : "text-[9px] text-white/30"
              }
            >
              {spec.id}
              {count > 0 ? `:${count}` : ""}
            </span>
          );
        })}
      </div>

      {newestFirst.length ? (
        <ol className="flex flex-col gap-0.5">
          {newestFirst.map((entry) => (
            <li
              key={entry.id}
              data-session-pow-log-row={entry.catalogId}
              title={entry.label}
              className="min-w-0 truncate"
            >
              <span className="text-white/40">{clockLabel(entry.at)}</span>
              <span className="text-white/90"> {formatSessionPowLogLine(entry)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p data-session-pow-log-empty="" className="text-white/40">
          waiting for work
        </p>
      )}
    </div>
  );
}
