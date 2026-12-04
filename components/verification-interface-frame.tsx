"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MobileBlockScreen } from "@/components/MobileBlockScreen";
import { SessionCommandBridgeProvider } from "@/components/session-view/session-command-bridge";
import { SessionDataCard } from "@/components/session-view/session-data-card";
import { SessionGuidePanel } from "@/components/session-view/session-guide-panel";
import { SessionTopicCard } from "@/components/session-view/work-canvas-dock-bar";
import { SessionWorkSurface } from "@/components/session-view/session-work-surface";
import { useUnsysCanvasSwitch } from "@/lib/unsys-canvas/use-unsys-canvas-switch";

const UnsysCanvasHost = dynamic(
  () => import("@/components/unsys-canvas/unsys-canvas-host").then((mod) => mod.UnsysCanvasHost),
  { ssr: false },
);
import { FALLBACK_AESTHETIC_IMAGES } from "@/lib/aesthetics";
import { isSmartphoneClient } from "@/lib/is-smartphone";
import { protocolSettingsPreviewScene } from "@/lib/organization/protocol-settings-preview";
import { SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS } from "@/lib/session-sidebar";
import {
  parseSessionCanvasStyle,
  parseSessionSidebarStyle,
  sessionCanvasExcalidrawChrome,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";
import {
  authoringOpeningCanvasScene,
  serializeFlowOpeningCanvasScene,
} from "@/lib/work-canvas/flow-opening-canvas";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";

const LiveExcalidrawCanvas = dynamic(
  () => import("@/components/ExcalidrawCanvas").then((mod) => mod.ExcalidrawCanvas),
  { ssr: false },
);

export type VerificationInterfaceMode = "prepare" | "preview";

export function VerificationInterfaceFrame({
  mode,
  title,
  style,
  scene,
  viewOnly = false,
  saveUrl = null,
}: {
  mode: VerificationInterfaceMode;
  title: string;
  style: SessionSidebarStyle;
  scene?: IleWorkCanvasScene | null;
  viewOnly?: boolean;
  saveUrl?: string | null;
}) {
  const unsysCanvasEnabled = useUnsysCanvasSwitch();
  const [mobile, setMobile] = useState(false);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  useEffect(() => {
    setMobile(isSmartphoneClient());
  }, []);

  const parsed = parseSessionSidebarStyle(style);
  const boardStyle = useMemo(() => {
    if (mode === "prepare") {
      return {
        ...parsed,
        canvas: { ...parseSessionCanvasStyle(parsed.canvas), zenMode: false },
      };
    }
    if (viewOnly) {
      return { ...parsed, backgroundImage: null };
    }
    return parsed;
  }, [mode, parsed, viewOnly]);
  const chrome = sessionCanvasExcalidrawChrome(boardStyle.canvas);
  const initialScene = useMemo(() => {
    if (mode === "preview") return protocolSettingsPreviewScene();
    return authoringOpeningCanvasScene(scene, chrome);
  }, [chrome, mode, scene]);
  const liveRef = useRef<IleWorkCanvasScene>(initialScene);
  const brandStill = viewOnly ? "" : String(boardStyle.backgroundImage || "").trim();
  const topicUrls = brandStill ? [brandStill] : [];
  const systemImages =
    viewOnly || topicUrls.length === 0 ? FALLBACK_AESTHETIC_IMAGES : undefined;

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
        className="pointer-events-none absolute left-3 top-3 z-20 font-mono text-[10px] uppercase tracking-[0.22em] text-white/80"
        data-settings-preview-kicker=""
      >
        Preview — this is what a runner sees.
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
    <SessionTopicCard
      key={brandStill || "system"}
      id={mode === "prepare" ? "prepare-board" : "settings-preview"}
      title={title}
      image={brandStill || null}
      customUrls={topicUrls}
      systemImages={systemImages}
      sidebarStyle={boardStyle}
    />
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

  return (
    <div
      className="flex h-dvh min-h-0 min-w-0 flex-1"
      data-prepare-board={mode === "prepare" ? "" : undefined}
      data-settings-preview={mode === "preview" ? "" : undefined}
    >
      {unsysCanvasEnabled ? (
        <div className="relative h-full min-h-0 w-full" data-unsys-canvas-preview="">
          {previewKicker}
          {message ? (
            <div className="absolute bottom-3 left-3 z-20 font-mono text-[11px] text-white/80">
              {saved === "saving" ? "Saving…" : message}
            </div>
          ) : null}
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
      ) : (
      <SessionCommandBridgeProvider>
        <SessionWorkSurface
          mode="verification-tap"
          stackBelow
          sidebarStyle={boardStyle}
          chapters={
            <SessionTopicCard
              key={brandStill || "system"}
              id={mode === "prepare" ? "prepare-board" : "settings-preview"}
              title={title}
              image={brandStill || null}
              customUrls={topicUrls}
              systemImages={systemImages}
              sidebarStyle={boardStyle}
            />
          }
          focus={<SessionGuidePanel guide="verification" inertCommands />}
          signals={
            <SessionDataCard
              audioEnabled={false}
              museEnabled={false}
              videoEnabled={false}
              screenEnabled={false}
            />
          }
          actions={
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
              <button
                type="button"
                className={`${SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS} w-full`}
              >
                Exit
              </button>
            )
          }
          stage={
            <div className="relative h-full min-h-0 w-full">
              {mode === "preview" ? (
                <div
                  className="pointer-events-none absolute left-3 top-3 z-20 font-mono text-[10px] uppercase tracking-[0.22em] text-white/80"
                  data-settings-preview-kicker=""
                >
                  Preview — this is what a runner sees.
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
              )}
              {message ? (
                <div className="absolute bottom-3 left-3 z-20 font-mono text-[11px] text-white/80">
                  {saved === "saving" ? "Saving…" : message}
                </div>
              ) : null}
              <LiveExcalidrawCanvas
                boardId={mode === "prepare" ? "prepare-board" : "settings-preview"}
                sidebarStyle={boardStyle}
                liveCanvasChrome
                viewModeEnabled={viewOnly}
                initialSceneData={initialScene}
                onSceneChange={(next) => {
                  liveRef.current =
                    mode === "prepare" ? authoringOpeningCanvasScene(next, chrome) : next;
                }}
              />
            </div>
          }
        />
      </SessionCommandBridgeProvider>
      )}
    </div>
  );
}
