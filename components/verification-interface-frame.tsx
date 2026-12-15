"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MobileBlockScreen } from "@/components/MobileBlockScreen";
import { SessionDataCard } from "@/components/session-view/session-data-card";
import {
  SessionTopicCard,
  SessionTopicCardTimerProvider,
} from "@/components/session-view/work-canvas-dock-bar";
import { TapLiveClock } from "@/components/verify-session/verify-live-clock";

const UnsysCanvasHost = dynamic(
  () => import("@/components/unsys-canvas/unsys-canvas-host").then((mod) => mod.UnsysCanvasHost),
  { ssr: false },
);
import { isSmartphoneClient } from "@/lib/is-smartphone";
import { protocolSettingsPreviewScene } from "@/lib/organization/protocol-settings-preview";
import { SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS } from "@/lib/session-sidebar";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import { OrgLogoProvider } from "@/components/session-view/canvas-org-logo";
import { useSessionSidebarStyle } from "@/lib/use-session-sidebar-style";
import {
  parseSessionCanvasStyle,
  sessionCanvasExcalidrawChrome,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";
import {
  authoringOpeningCanvasScene,
  serializeFlowOpeningCanvasScene,
} from "@/lib/work-canvas/flow-opening-canvas";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";

export type VerificationInterfaceMode = "prepare" | "preview";

export function VerificationInterfaceFrame(props: {
  mode: VerificationInterfaceMode;
  title: string;
  style: SessionSidebarStyle;
  scene?: IleWorkCanvasScene | null;
  viewOnly?: boolean;
  saveUrl?: string | null;
  logoUrl?: string | null;
}) {
  return (
    <LtiThemeShell>
      <VerificationInterfaceFrameInner {...props} />
    </LtiThemeShell>
  );
}

function VerificationInterfaceFrameInner({
  mode,
  title,
  scene,
  viewOnly = false,
  saveUrl = null,
  logoUrl = null,
}: {
  mode: VerificationInterfaceMode;
  title: string;
  style: SessionSidebarStyle;
  scene?: IleWorkCanvasScene | null;
  viewOnly?: boolean;
  saveUrl?: string | null;
  logoUrl?: string | null;
}) {
  const [mobile, setMobile] = useState(false);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  useEffect(() => {
    setMobile(isSmartphoneClient());
  }, []);

  const hostedStyle = useSessionSidebarStyle();
  const boardStyle = useMemo(() => {
    if (mode === "prepare") {
      return {
        ...hostedStyle,
        canvas: { ...parseSessionCanvasStyle(hostedStyle.canvas), zenMode: false },
      };
    }
    return hostedStyle;
  }, [hostedStyle, mode]);
  const chrome = sessionCanvasExcalidrawChrome(boardStyle.canvas);
  const initialScene = useMemo(() => {
    if (mode === "preview") return protocolSettingsPreviewScene();
    return authoringOpeningCanvasScene(scene, chrome);
  }, [chrome, mode, scene]);
  const liveRef = useRef<IleWorkCanvasScene>(initialScene);

  const persist = useCallback(
    async (close: boolean) => {
      if (!saveUrl) return;
      setSaved("saving");
      try {
        const res = await fetch(saveUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            opening_canvas_scene: serializeFlowOpeningCanvasScene(liveRef.current),
          }),
        });
        if (!res.ok) throw new Error("save failed");
        setSaved("saved");
        setMessage(close ? "Saved. You can close this tab." : "Starting board saved.");
      } catch {
        setSaved("error");
        setMessage("Could not save the starting board.");
      }
    },
    [saveUrl],
  );

  const noopAsk = useCallback(async () => ({ text: "" }), []);

  if (mobile) {
    return <MobileBlockScreen product="tap" showDashboardLink={false} />;
  }

  const previewKicker =
    mode === "preview" ? (
      <div
        className="shrink-0 border-b px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--session-sidebar-text,#e4e4e7)]"
        style={{ borderColor: "var(--session-sidebar-border, rgba(255,255,255,0.10))" }}
        data-settings-preview-kicker=""
      >
        Preview. This is what a runner sees.
      </div>
    ) : (
      <div
        className="absolute right-3 top-3 z-20 flex gap-2"
        data-prepare-board-actions=""
      >
        <button
          type="button"
          className={SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS}
          data-prepare-board-save=""
          onClick={() => void persist(false)}
        >
          Save starting board
        </button>
      </div>
    );

  const topicSlot = (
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
      <SessionTopicCard
        id={mode === "prepare" ? "prepare-board" : "settings-preview"}
        title={title}
        logoUrl={logoUrl}
      />
    </SessionTopicCardTimerProvider>
  );
  const dataSlot = (
    <SessionDataCard
      audioEnabled={false}
      museEnabled={false}
      videoEnabled={false}
      screenEnabled={false}
    />
  );
  const actionSlot =
    mode === "prepare" ? (
      <button
        type="button"
        data-prepare-board-done=""
        className={`${SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS} w-full`}
        onClick={() => void persist(true)}
      >
        Done
      </button>
    ) : (
      <button type="button" className={`${SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS} w-full`}>
        Exit
      </button>
    );

  const frame = (
    <div
      className="flex h-dvh min-h-0 min-w-0 flex-1"
      data-prepare-board={mode === "prepare" ? "" : undefined}
      data-settings-preview={mode === "preview" ? "" : undefined}
    >
      <div className="relative flex h-full min-h-0 w-full flex-col" data-unsys-canvas-preview="">
        {previewKicker}
        {message ? (
          <div className="absolute bottom-3 left-3 z-20 font-mono text-[11px] text-[var(--session-sidebar-text,#e4e4e7)]">
            {saved === "saving" ? "Saving…" : message}
          </div>
        ) : null}
        <div className="relative min-h-0 min-w-0 flex-1">
          <UnsysCanvasHost
            boardId={mode === "prepare" ? "prepare-board" : "settings-preview"}
            sidebarStyle={boardStyle}
            liveCanvasChrome
            viewModeEnabled={viewOnly}
            inertCommands
            initialScene={initialScene}
            onSceneChange={(next) => {
              liveRef.current =
                mode === "prepare" ? authoringOpeningCanvasScene(next, chrome) : next;
            }}
            onAsk={noopAsk}
            slots={{
              topic: topicSlot,
              footer: dataSlot,
              actions: actionSlot,
            }}
          />
        </div>
      </div>
    </div>
  );
  return <OrgLogoProvider logoUrl={logoUrl}>{frame}</OrgLogoProvider>;
}
