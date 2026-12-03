"use client";

import { useState, type ReactNode } from "react";
import {
  SESSION_DATA_CARD_REM,
  sessionSidebarHasSection,
  sessionSidebarRailStyle,
  type SessionSidebarMode,
} from "@/lib/session-sidebar";
import {
  isDefaultSessionSidebarStyle,
  sessionSidebarStyleCssVars,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";
import { useSessionSidebarStyle } from "@/lib/use-session-sidebar-style";
import { SessionElapsedTimer, SessionTopicCardTimerProvider } from "@/components/session-view/work-canvas-dock-bar";

const SECTION_LABEL = {
  signals: "Data",
} as const;

const FOCUS_TAB_CLASS =
  "min-w-0 flex-1 rounded-none px-2 py-1 text-left font-mono font-semibold uppercase tracking-[0.1em]";

export function IleWorkCanvasTimer({
  remainingSeconds,
}: {
  remainingSeconds: number;
}) {
  const m = Math.floor(Math.max(0, remainingSeconds) / 60);
  const s = Math.max(0, remainingSeconds) % 60;
  const label = `${m}:${String(s).padStart(2, "0")}`;
  const urgent = remainingSeconds <= 15;
  return (
    <span
      data-ile-work-canvas-timer
      data-ile-work-canvas-timer-urgent={urgent ? "true" : undefined}
      className={`font-mono text-lg font-semibold uppercase tracking-wider tabular-nums ${
        urgent ? "text-amber-300" : "text-neutral-200"
      }`}
      title="Work canvas timer"
    >
      {label}
    </span>
  );
}



/**
 * Shared left rail. Matches the dashboard 16rem column.
 * The first block is one static topic card.
 * The focus slot fills whatever height is left under that card and above Data.
 * Learn, Calibrate, and Verification pass their own commands, help, and harness
 * in that slot. Other modes keep session resources there when a resources
 * panel is passed.
 * Sections stack flush. The rail itself does not scroll. It does not collapse.
 */
export function SessionSidebar({
  mode,
  clock = null,
  focus = null,
  focusLabel = null,
  chapters = null,
  signals = null,
  transcript: _transcript = null,
  actions = null,
  resources = null,
  resourcesOpen,
  onResourcesOpenChange,
  elapsedStartedAt = null,
  fillWidth = false,
  className = "",
  sidebarStyle: sidebarStyleProp,
}: {
  mode: SessionSidebarMode;
  clock?: ReactNode;
  /** Learn elapsed clock. Other modes keep the countdown in `clock`. */
  elapsedStartedAt?: string | null;
  /** Block between the topic card and Data. Actions, stashed text, or generated questions. */
  focus?: ReactNode;
  focusLabel?: string | null;
  chapters?: ReactNode;
  signals?: ReactNode;
  transcript?: ReactNode;
  /** Bottom row. Learn uses it for Exit. Other flows use it for End session. */
  actions?: ReactNode;
  /** Workspace files. Shown as the second focus tab outside Learn. */
  resources?: ReactNode;
  resourcesOpen?: boolean;
  onResourcesOpenChange?: (open: boolean) => void;
  /** Narrow Calibrate: the rail uses the width under the canvas instead of 16rem. */
  fillWidth?: boolean;
  className?: string;
  /** Dashboard preview passes a draft. Live sessions load the org style. */
  sidebarStyle?: SessionSidebarStyle | null;
}) {
  const loadedStyle = useSessionSidebarStyle();
  const sidebarStyle = sidebarStyleProp ?? loadedStyle;
  const styleVars = sessionSidebarStyleCssVars(sidebarStyle);
  const [uncontrolledResources, setUncontrolledResources] = useState(false);
  const resourcesOpenNow = resourcesOpen ?? uncontrolledResources;
  const selectResources = (next: boolean) => {
    if (resourcesOpen === undefined) setUncontrolledResources(next);
    onResourcesOpenChange?.(next);
  };
  const showClock = sessionSidebarHasSection(mode, "clock") && clock != null;
  const showFocus = sessionSidebarHasSection(mode, "focus") && focus != null;
  const showTopic = sessionSidebarHasSection(mode, "chapters") && chapters != null;
  const showSignals = sessionSidebarHasSection(mode, "signals") && signals != null;
  const resourcesInFocus = showFocus && resources != null && mode !== "ile";
  const dataCardHeight = fillWidth ? "4.5rem" : `${SESSION_DATA_CARD_REM}rem`;

  const isDefaultTheme = isDefaultSessionSidebarStyle(sidebarStyle);

  return (
    <aside
      data-session-sidebar
      data-session-sidebar-mode={mode}
      data-session-default-theme={isDefaultTheme ? "true" : undefined}
      style={
        fillWidth
          ? {
              width: "100%",
              minWidth: 0,
              maxWidth: "100%",
              height: "42%",
              flexShrink: 0,
              ["--session-topic-card-height" as string]: "7rem",
              ...styleVars,
              backgroundColor: sidebarStyle.tokens.background,
              borderColor: sidebarStyle.tokens.border,
              color: sidebarStyle.tokens.text,
            }
          : {
              ...sessionSidebarRailStyle(false),
              ...styleVars,
              backgroundColor: sidebarStyle.tokens.background,
              borderColor: sidebarStyle.tokens.border,
              color: sidebarStyle.tokens.text,
            }
      }
      className={`relative box-border flex h-full min-h-0 flex-col overflow-hidden border-r border-white/30 bg-black ${className}`.trim()}
    >
      {showTopic ? (
        <SessionTopicCardTimerProvider
          timer={
            mode === "ile" ? (
              <SessionElapsedTimer startedAt={elapsedStartedAt} />
            ) : showClock ? (
              <div
                data-session-sidebar-clock
                data-session-topic-card-timer
                className="pointer-events-none max-w-full [&>div]:px-0 [&>div]:py-0"
              >
                {clock}
              </div>
            ) : null
          }
        >
          <div data-session-sidebar-section="topic" className="relative shrink-0">
            {chapters}
          </div>
        </SessionTopicCardTimerProvider>
      ) : null}
      {resources != null && !resourcesInFocus && mode !== "ile" ? (
        <div className="shrink-0 border-b border-white/30 bg-black">
          <button
            type="button"
            data-ile-global-resources
            data-session-sidebar-section="resources"
            aria-expanded={resourcesOpenNow}
            onClick={() => selectResources(!resourcesOpenNow)}
            className="flex w-full items-center justify-between gap-2 rounded-none px-2 py-1 text-left font-mono text-[11px] font-semibold uppercase leading-none tracking-[0.18em] text-white/80 hover:bg-white hover:text-black"
          >
            <span>session resources</span>
          </button>
          {resourcesOpenNow ? (
            <div data-session-sidebar-resources className="overflow-y-auto border-t border-white/25">
              {resources}
            </div>
          ) : null}
        </div>
      ) : null}
      {showFocus ? (
            <section
              data-session-sidebar-section="focus"
              data-session-sidebar-focus
              className="relative flex min-h-0 flex-1 flex-col overflow-hidden border-b border-white/40 bg-black"
            >
              {resourcesInFocus ? (
                <div role="tablist" className="relative z-[2] flex shrink-0 border-b border-white/30 bg-black">
                  <button
                    type="button"
                    role="tab"
                    data-session-sidebar-focus-label
                    data-session-sidebar-focus-tab="main"
                    aria-selected={!resourcesOpenNow}
                    onClick={() => selectResources(false)}
                    className={`${FOCUS_TAB_CLASS} text-[10px] ${
                      resourcesOpenNow ? "text-white/40 hover:text-white" : "bg-white text-black"
                    }`}
                  >
                    {focusLabel}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-ile-global-resources
                    data-session-sidebar-section="resources"
                    data-session-sidebar-focus-tab="resources"
                    aria-expanded={resourcesOpenNow}
                    aria-selected={resourcesOpenNow}
                    onClick={() => selectResources(!resourcesOpenNow)}
                    className={`${FOCUS_TAB_CLASS} text-[11px] ${
                      resourcesOpenNow ? "bg-white text-black" : "text-white/40 hover:text-white"
                    }`}
                  >
                    session resources
                  </button>
                </div>
              ) : focusLabel ? (
                <div className="relative z-[2] flex shrink-0 items-center gap-2 border-b border-white/30 bg-black px-2 py-1">
                  <p
                    data-session-sidebar-focus-label
                    className="min-w-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white"
                  >
                    {focusLabel}
                  </p>
                </div>
              ) : null}
              {resourcesInFocus && resourcesOpenNow ? (
                <div data-session-sidebar-resources className="relative z-[2] min-h-0 flex-1 overflow-y-auto">
                  {resources}
                </div>
              ) : (
                <div className="relative z-[2] flex min-h-0 flex-1 flex-col overflow-hidden">{focus}</div>
              )}
            </section>
      ) : null}
        {showSignals ? (
          <div data-session-sidebar-section="signals" className="shrink-0 bg-black">
            <div className="flex items-center gap-2 border-b border-white/30 px-2 py-1">
              <p
                data-session-sidebar-signals-label
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white"
              >
                {SECTION_LABEL.signals}
              </p>
            </div>
            <div
              data-session-sidebar-signals-frame
              style={{ height: dataCardHeight, minHeight: dataCardHeight }}
              className="relative w-full min-w-0 overflow-hidden border border-white/25 bg-black"
            >
              {signals}
            </div>
          </div>
        ) : null}
        {actions != null ? (
          <div
            data-session-sidebar-actions
            className="shrink-0 bg-black px-1.5 py-1.5"
          >
            <div className="flex w-full min-w-0 items-center gap-1">{actions}</div>
          </div>
        ) : null}
    </aside>
  );
}
