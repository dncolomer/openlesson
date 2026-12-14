"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LoadingStatusMessage } from "@/components/LoadingStatusMessage";
import { SessionConsoleMarks } from "@/components/session-view/session-console-marks";
import { useSessionLoadingLine } from "@/components/session-view/session-loading-line-context";
import type { SessionViewTranslate } from "@/components/session-view/types";
import {
  formatSessionLoadingLine,
  sessionLoadingLine,
  type SessionLoadingLineInput,
} from "@/lib/session-loading-line";
import { sessionFieldLoadProgress } from "@/lib/session-field-gate";

export function IleStartLoading({
  t,
  statusLabel = null,
  fieldStatus = null,
  fieldError = null,
  onRetry,
  children = null,
  hook,
  settings,
  title,
  name,
  topic,
  description,
  haystack,
  locale,
  seed,
}: {
  t: SessionViewTranslate;
  /** Replaces "Starting the protocol" when this same plate is a save or a route wait. */
  statusLabel?: string | null;
  fieldStatus?: "preparing" | "failed" | null;
  fieldError?: string | null;
  onRetry?: () => void;
  /** Extra readout under the loading line. */
  children?: ReactNode;
} & SessionLoadingLineInput) {
  const fromContext = useSessionLoadingLine();
  const line = sessionLoadingLine({
    hook: hook ?? fromContext.hook,
    settings: settings ?? fromContext.settings,
    title: title ?? fromContext.title,
    name: name ?? fromContext.name,
    topic: topic ?? fromContext.topic,
    description: description ?? fromContext.description,
    haystack: haystack ?? fromContext.haystack,
    locale: locale ?? fromContext.locale,
    seed: seed ?? fromContext.seed,
  });
  const display = formatSessionLoadingLine(line);

  const [elapsedMs, setElapsedMs] = useState(0);
  useEffect(() => {
    if (fieldStatus !== "preparing") return;
    const started = Date.now();
    setElapsedMs(0);
    const timer = window.setInterval(() => setElapsedMs(Date.now() - started), 400);
    return () => window.clearInterval(timer);
  }, [fieldStatus]);
  const field = fieldStatus
    ? sessionFieldLoadProgress({ status: fieldStatus, elapsedMs, error: fieldError })
    : null;

  return (
    <div data-ile-start-loading className="flex w-full max-w-2xl flex-col">
      <div data-ile-start-plate className="relative border border-[color:var(--session-sidebar-border,rgba(255,255,255,0.10))] bg-[var(--session-sidebar-bg,#111113)]">
        <SessionConsoleMarks />
        <div className="relative z-[2] px-5 py-5 sm:px-7 sm:py-6">
          <div data-ile-start-status="">
            <LoadingStatusMessage
              message={statusLabel?.trim() || t("session.startLoading")}
              className="text-left"
              size="sm"
            />
          </div>
          <section data-ile-start-hook="" className="mt-6 border-t border-white/25 pt-5">
            <p
              key={display}
              data-ile-start-hook-line={line.kind}
              className="session-loading-line text-left font-serif text-base leading-relaxed tracking-wide text-pretty sm:text-lg"
            >
              {line.kind === "quote" ? (
                <>
                  <span>&ldquo;{line.text}&rdquo;</span>
                  {line.attribution ? (
                    <span className="mt-3 block font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--session-sidebar-muted,#a1a1aa)]">
                      {line.attribution}
                    </span>
                  ) : null}
                </>
              ) : (
                line.text
              )}
            </p>
            {field ? (
              <div className="mt-5 border-t border-white/25 pt-4">
                <p className="font-mono text-xs leading-relaxed text-white" data-session-field-label>
                  {field.label}
                </p>
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={field.percent}
                  aria-label={field.label}
                  className="mt-3 h-1 w-full bg-white/20"
                >
                  <div className="h-full bg-white" style={{ width: `${field.percent}%` }} />
                </div>
              </div>
            ) : null}
            {fieldStatus === "failed" && onRetry ? (
              <button
                type="button"
                data-session-field-retry=""
                onClick={onRetry}
                className="mt-4 text-left font-mono text-xs uppercase tracking-[0.18em] text-white underline"
              >
                Try again
              </button>
            ) : null}
            {children ? <div className="mt-5 border-t border-white/25 pt-5">{children}</div> : null}
          </section>
        </div>
      </div>
    </div>
  );
}
