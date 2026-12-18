"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { useHostedAppearance } from "@/components/hosted-appearance-shell";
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
  const { appearance } = useHostedAppearance();
  const style = useSessionSidebarStyle();
  const initialScene = useMemo(() => demoWorkOpeningScene(), []);
  const [, setScene] = useState<IleWorkCanvasScene>(initialScene);
  const noopAsk = useCallback(async () => ({ text: "" }), []);

  return (
    <LtiThemeShell audience="lti">
      <div
        className="flex h-dvh min-h-0 flex-col bg-[var(--kr-bg)] text-[var(--kr-ink)]"
        data-public-knowledge-region-shell=""
        data-region-theme={appearance}
        data-demo-work-canvas=""
      >
        <header
          className="flex h-9 shrink-0 items-center justify-between gap-3 border-b border-[var(--kr-border)] bg-[var(--kr-surface)] px-3 sm:px-4"
          data-demo-work-header=""
        >
          <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
            Uncertain Systems · Demo · Local canvas
            <span className="text-[var(--kr-ink)]" data-demo-work-problem="">
              {" "}
              · {LMS_DEMO_CATALOG_PROBLEM.name}
            </span>
          </p>
          <nav className="flex shrink-0 items-center gap-2" aria-label="Demo">
            <a
              href={PUBLIC_DEMO_HUB_PATH}
              className="inline-flex h-6 items-center border border-[var(--kr-border-strong)] px-2.5 text-xs text-[var(--kr-ink)]"
            >
              Demo home
            </a>
            <a
              href={PUBLIC_DEMO_RESULTS_PATH}
              className="inline-flex h-6 items-center border border-[var(--kr-ink)] bg-[var(--kr-ink)] px-2.5 text-xs text-[var(--kr-accent-fg)]"
            >
              Group results
            </a>
          </nav>
        </header>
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
