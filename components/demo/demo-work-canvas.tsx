"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { SessionTopicCard, SessionTopicCardTimerProvider } from "@/components/session-view/work-canvas-dock-bar";
import { TapLiveClock } from "@/components/verify-session/verify-live-clock";
import { PUBLIC_DEMO_HUB_PATH, PUBLIC_DEMO_RESULTS_PATH } from "@/lib/demo/demo-hub";
import { demoWorkOpeningScene } from "@/lib/demo/demo-work-scene";
import { LMS_DEMO_CATALOG_PROBLEM } from "@/lib/demo/lms-journey";
import { SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS } from "@/lib/session-sidebar";
import { useSessionSidebarStyle } from "@/lib/use-session-sidebar-style";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";

const UnsysCanvasHost = dynamic(
  () => import("@/components/unsys-canvas/unsys-canvas-host").then((mod) => mod.UnsysCanvasHost),
  { ssr: false },
);

export function DemoWorkCanvas() {
  const style = useSessionSidebarStyle();
  const initialScene = useMemo(() => demoWorkOpeningScene(), []);
  const [, setScene] = useState<IleWorkCanvasScene>(initialScene);
  const noopAsk = useCallback(async () => ({ text: "" }), []);

  return (
    <LtiThemeShell audience="lti">
      <div
        className="flex h-dvh min-h-0 flex-col bg-[var(--kr-bg)] text-[var(--kr-ink)]"
        data-public-knowledge-region-shell=""
        data-demo-work-canvas=""
      >
        <div className="flex shrink-0 flex-col gap-2 border-b border-[var(--kr-border)] bg-[var(--kr-surface)] px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
              Uncertain Systems · Demo data · Local canvas
            </p>
            <h1 className="mt-1 text-base font-semibold text-[var(--kr-ink)]">
              {LMS_DEMO_CATALOG_PROBLEM.name}
            </h1>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]" data-demo-work-problem="">
              {LMS_DEMO_CATALOG_PROBLEM.challenge}
            </p>
            <p className="mt-1 text-xs text-[var(--kr-ink-muted)]">
              Draw on the board below. This canvas stays in the browser and does not write production
              data.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={PUBLIC_DEMO_HUB_PATH}
              className="inline-flex h-9 items-center border border-[var(--kr-border-strong)] px-3 text-sm"
            >
              Demo home
            </a>
            <a
              href={PUBLIC_DEMO_RESULTS_PATH}
              className="inline-flex h-9 items-center border border-[var(--kr-ink)] bg-[var(--kr-ink)] px-3 text-sm text-[var(--kr-accent-fg)]"
            >
              Class results
            </a>
          </div>
        </div>
        <div className="relative min-h-0 min-w-0 flex-1">
          <UnsysCanvasHost
            boardId="demo-work"
            sidebarStyle={style}
            liveCanvasChrome
            inertCommands
            initialScene={initialScene}
            onSceneChange={setScene}
            onAsk={noopAsk}
            slots={{
              topic: (
                <SessionTopicCardTimerProvider
                  timer={
                    <TapLiveClock
                      label="Time left"
                      remainingSeconds={15 * 60}
                      waiting={false}
                      listening={false}
                      placement="card"
                    />
                  }
                >
                  <SessionTopicCard id="demo-work" title={LMS_DEMO_CATALOG_PROBLEM.name} />
                </SessionTopicCardTimerProvider>
              ),
              actions: (
                <a
                  href={PUBLIC_DEMO_HUB_PATH}
                  className={`${SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS} w-full text-center`}
                >
                  Exit
                </a>
              ),
            }}
          />
        </div>
      </div>
    </LtiThemeShell>
  );
}
