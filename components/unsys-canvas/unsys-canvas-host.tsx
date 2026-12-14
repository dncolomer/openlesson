"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CanvasCommandRail, UnsysCanvas } from "unsys-canvas";
import type {
  UnsysCanvasAskInput,
  UnsysCanvasEvent,
  UnsysCanvasHostCommand,
  UnsysCanvasScene,
} from "unsys-canvas";
import type {
  UnsysCanvasBoardEditPolicy,
  UnsysCanvasCommandBridge,
  UnsysCanvasHandle,
  UnsysCanvasSpawnRegion,
} from "unsys-canvas/core";
import {
  createHostCommandBridge,
  hostCanvasPresence,
} from "@/lib/unsys-canvas/extended-commands-from-canvas";
import type { ProblemCommandsConfig } from "@/lib/extended-commands/types";
import "unsys-canvas/styles.css";
import { SelectedToolsCanvasFrame } from "@/components/unsys-canvas/selected-tools-canvas-frame";
import { SessionPowLogOverlay } from "@/components/session-view/session-pow-log-overlay";
import { configHasSelectedPowerTools } from "@/lib/lti/student-tools";
import {
  usePublishSessionProof,
  useSessionBranchSlot,
} from "@/components/session-view/session-policy-context";
import { unsysCanvasLearnOnlyHostCommands } from "@/lib/unsys-canvas/unsys-canvas-host-commands";
import {
  UnsysCanvasPowAdapter,
  unsysCanvasHistoryFromKeyboardEvent,
} from "@/lib/unsys-canvas/unsys-canvas-pow-adapter";
import { useHostedAppearance } from "@/components/hosted-appearance-shell";
import {
  adaptHostedLightBoardElement,
  adaptHostedLightBoardScene,
  hostedLightBoardSceneNeedsAdapt,
  installHostedLightBoardGridPatch,
} from "@/lib/hosted-appearance";
import { sessionSidebarStyleToUnsysCanvasStyle } from "@/lib/unsys-canvas/unsys-canvas-style";
import { SESSION_DATA_CARD_REM } from "@/lib/session-sidebar";
import {
  sessionCanvasExcalidrawChrome,
  sessionSidebarStyleCssVars,
  type SessionSidebarStyle,
} from "@/lib/session-sidebar-style";
import { openCanvasScene } from "@/lib/work-canvas/work-canvas-open-scene";
import type { IleWorkCanvasAskKind } from "@/lib/work-canvas/work-canvas-commands";
import type {
  IleWorkCanvasElement,
  IleWorkCanvasFiles,
  IleWorkCanvasScene,
  IleWorkCanvasSkeleton,
} from "@/lib/work-canvas/work-canvas";
import type { IleWorkCanvasPowEvent } from "@/lib/work-canvas/work-canvas-pow";

function asAppScene(scene: UnsysCanvasScene): IleWorkCanvasScene {
  return scene as unknown as IleWorkCanvasScene;
}

/**
 * The Data card is `absolute inset-0`. The package footer slot has no
 * relative frame, so without this wrap the standby overlay covers the host.
 */
function UnsysCanvasDataSlot({
  children,
  sidebarStyle,
}: {
  children: ReactNode;
  sidebarStyle?: SessionSidebarStyle | null;
}) {
  return (
    <div
      data-unsys-canvas-data-slot=""
      data-session-sidebar=""
      className="shrink-0 bg-transparent"
      style={sessionSidebarStyleCssVars(sidebarStyle ?? null)}
    >
      <div
        className="flex items-center gap-2 border-b px-2 py-1"
        style={{ borderColor: "var(--session-sidebar-border, rgba(255,255,255,0.3))" }}
      >
        <p
          className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em]"
          style={{ color: "var(--session-sidebar-text, #e8eaee)" }}
        >
          Data
        </p>
      </div>
      <div
        data-unsys-canvas-data-frame=""
        style={{
          height: `${SESSION_DATA_CARD_REM}rem`,
          minHeight: `${SESSION_DATA_CARD_REM}rem`,
          borderColor: "var(--session-sidebar-border, rgba(255,255,255,0.25))",
        }}
        className="relative w-full min-w-0 overflow-hidden border bg-[var(--unsys-canvas-sidebar-panel,#000)]"
      >
        {children}
      </div>
    </div>
  );
}

export function UnsysCanvasHost({
  boardId,
  initialScene,
  onSceneChange,
  onAsk,
  onCanvasPowActions,
  sidebarStyle = null,
  slots,
  commands,
  applyElements = null,
  applyElementsNonce = null,
  applyFiles = null,
  applyRemoveElementIds = null,
  heliosBusy = false,
  onLearnerWaitChange,
  dictateTranscript,
  getLiveTranscript,
  onDictateActive,
  viewModeEnabled = false,
  liveCanvasChrome = false,
  inertCommands = false,
  className,
  commandsConfig = null,
  commandBridge = null,
  commandActor = null,
  commandSessionId = null,
  commandPrivateToken = null,
  commandPreview = false,
  restrictBuiltinCatalog = false,
  spawnRegion = null,
  teamId = null,
  boardEditPolicy = null,
}: {
  boardId: string;
  initialScene?: IleWorkCanvasScene | null;
  onSceneChange: (scene: IleWorkCanvasScene) => void;
  onAsk: (input: {
    prompt: string;
    selectedElements: IleWorkCanvasElement[];
    scene: IleWorkCanvasScene;
    kind?: IleWorkCanvasAskKind;
  }) => Promise<{
    text: string;
    elements?: IleWorkCanvasSkeleton[] | null;
    origin?: { x?: number; y?: number } | null;
    raw?: string | null;
  }>;
  onCanvasPowActions?: (events: IleWorkCanvasPowEvent[]) => void;
  sidebarStyle?: SessionSidebarStyle | null;
  slots?: {
    topic?: ReactNode;
    commands?: ReactNode;
    footer?: ReactNode;
    actions?: ReactNode;
  };
  commands?: readonly UnsysCanvasHostCommand[];
  applyElements?: readonly unknown[] | null;
  applyElementsNonce?: string | number | null;
  applyFiles?: IleWorkCanvasFiles | null;
  applyRemoveElementIds?: readonly string[] | null;
  heliosBusy?: boolean;
  onLearnerWaitChange?: (wait: { canvasLoading: boolean; waitingForXaiReply: boolean }) => void;
  dictateTranscript?: string;
  getLiveTranscript?: () => string;
  onDictateActive?: (active: boolean) => void;
  viewModeEnabled?: boolean;
  liveCanvasChrome?: boolean;
  inertCommands?: boolean;
  className?: string;
  commandsConfig?: ProblemCommandsConfig | null;
  commandBridge?: UnsysCanvasCommandBridge | null;
  commandActor?: { id: string; label?: string } | null;
  commandSessionId?: string | null;
  commandPrivateToken?: string | null;
  commandPreview?: boolean;
  restrictBuiltinCatalog?: boolean;
  spawnRegion?: UnsysCanvasSpawnRegion | null;
  teamId?: string | null;
  boardEditPolicy?: UnsysCanvasBoardEditPolicy | null;
}) {
  const publishSessionProof = usePublishSessionProof();
  const branchSlot = useSessionBranchSlot();
  const adapterRef = useRef(new UnsysCanvasPowAdapter());
  const canvasRef = useRef<UnsysCanvasHandle | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<IleWorkCanvasScene>(initialScene ?? { elements: [], appState: {}, files: {} });
  const onCanvasPowActionsRef = useRef(onCanvasPowActions);
  onCanvasPowActionsRef.current = onCanvasPowActions;
  const publishRef = useRef(publishSessionProof);
  publishRef.current = publishSessionProof;
  const [replaceScene, setReplaceScene] = useState<IleWorkCanvasScene | null>(null);
  const [replaceSceneNonce, setReplaceSceneNonce] = useState(0);
  const { appearance } = useHostedAppearance();
  const lightBoard = appearance === "light";
  useEffect(() => {
    installHostedLightBoardGridPatch();
  }, []);
  const lightBoardRef = useRef(lightBoard);
  lightBoardRef.current = lightBoard;
  const boardIdRef = useRef(boardId);
  if (boardIdRef.current !== boardId) {
    boardIdRef.current = boardId;
    adapterRef.current.reset(initialScene);
    sceneRef.current = initialScene ?? { elements: [], appState: {}, files: {} };
  }

  const modelRef = useRef(branchSlot);
  modelRef.current = branchSlot;

  const emitPow = useCallback((events: IleWorkCanvasPowEvent[]) => {
    if (!events.length) return;
    onCanvasPowActionsRef.current?.(events);
    publishRef.current(events);
  }, []);

  const handleSceneChange = useCallback(
    (scene: UnsysCanvasScene) => {
      const incoming = asAppScene(scene);
      const light = lightBoardRef.current;
      const next =
        light && hostedLightBoardSceneNeedsAdapt(incoming)
          ? adaptHostedLightBoardScene(incoming)
          : incoming;
      sceneRef.current = next;
      onSceneChange(next);
      if (light && next !== incoming) {
        adapterRef.current.syncWithoutEmit(next);
        setReplaceScene(next);
        setReplaceSceneNonce((n) => n + 1);
      }
    },
    [onSceneChange],
  );

  const handleEvents = useCallback((events: UnsysCanvasEvent[]) => {
    const pow = adapterRef.current.ingest(events, sceneRef.current);
    emitPow(pow);
  }, [emitPow]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const host = hostRef.current;
      if (host && event.target instanceof Node && !host.contains(event.target)) {
        return;
      }
      const action = unsysCanvasHistoryFromKeyboardEvent(event);
      if (!action) return;
      emitPow(adapterRef.current.noteHistory(action, "keyboard"));
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [emitPow]);

  const handleAsk = useCallback(
    async (input: UnsysCanvasAskInput) => {
      return onAsk({
        prompt: input.prompt,
        selectedElements: input.selectedElements as IleWorkCanvasElement[],
        scene: asAppScene(input.scene),
        kind: input.kind as IleWorkCanvasAskKind | undefined,
      });
    },
    [onAsk],
  );

  const applyHostScene = useCallback((scene: IleWorkCanvasScene) => {
    const next = lightBoardRef.current ? adaptHostedLightBoardScene(scene) : scene;
    adapterRef.current.syncWithoutEmit(next);
    sceneRef.current = next;
    setReplaceScene(next);
    setReplaceSceneNonce((n) => n + 1);
    onSceneChange(next);
  }, [onSceneChange]);

  const learnOnlyCommands = useMemo(
    () =>
      unsysCanvasLearnOnlyHostCommands({
        model: () =>
          modelRef.current?.status === "ready" ? modelRef.current.model : null,
        applyScene: applyHostScene,
      }),
    [applyHostScene],
  );

  const mergedCommands = useMemo(() => {
    const extra = commands ?? [];
    if (restrictBuiltinCatalog) return extra;
    const seen = new Set(extra.map((command) => command.id));
    return [...extra, ...learnOnlyCommands.filter((command) => !seen.has(command.id))];
  }, [commands, learnOnlyCommands, restrictBuiltinCatalog]);

  const resolvedBridge = useMemo(() => {
    if (commandBridge) return commandBridge;
    if (!commandsConfig?.commands.length) return null;
    return createHostCommandBridge({
      commandsConfig,
      sessionId: commandSessionId,
      privateToken: commandPrivateToken,
      preview: commandPreview,
    });
  }, [commandBridge, commandsConfig, commandSessionId, commandPrivateToken, commandPreview]);
  useEffect(() => {
    const presence = hostCanvasPresence(canvasRef.current);
    if (!presence.upsert || !commandActor?.id) return;
    presence.upsert({
      actorId: commandActor.id,
      label: commandActor.label || commandActor.id,
      kind: "learner",
      x: 0,
      y: 0,
    });
  }, [commandActor]);
  const packageStyle = sessionSidebarStyleToUnsysCanvasStyle(sidebarStyle);
  const openedScene = useMemo(() => {
    const opened = openCanvasScene(
      initialScene,
      true,
      sessionCanvasExcalidrawChrome(sidebarStyle?.canvas),
    );
    return lightBoard ? adaptHostedLightBoardScene(opened) : opened;
  }, [initialScene, lightBoard, sidebarStyle]);

  useEffect(() => {
    if (!lightBoard) return;
    const current = sceneRef.current;
    if (!hostedLightBoardSceneNeedsAdapt(current)) return;
    const next = adaptHostedLightBoardScene(current);
    adapterRef.current.syncWithoutEmit(next);
    sceneRef.current = next;
    setReplaceScene(next);
    setReplaceSceneNonce((n) => n + 1);
  }, [lightBoard]);
  const lightApplyElements = useMemo(() => {
    if (!lightBoard || !applyElements?.length) return applyElements;
    return applyElements.map((el) =>
      adaptHostedLightBoardElement(
        el as { strokeColor?: string | null; backgroundColor?: string | null },
      ),
    );
  }, [applyElements, lightBoard]);

  const canvas = (
      <UnsysCanvas
        boardId={boardId}
        className={className}
        initialScene={openedScene as UnsysCanvasScene}
        onSceneChange={handleSceneChange}
        onEvent={handleEvents}
        onAsk={handleAsk}
        style={packageStyle}
        commandsConfig={commandsConfig}
        commandBridge={resolvedBridge}
        actor={commandActor ?? { id: "learner" }}
        canvasRef={canvasRef}
        spawnRegion={spawnRegion}
        teamId={teamId}
        boardEditPolicy={boardEditPolicy}
        slots={{
          ...slots,
          footer: slots?.footer ? (
            <UnsysCanvasDataSlot sidebarStyle={sidebarStyle}>{slots.footer}</UnsysCanvasDataSlot>
          ) : slots?.footer,
          commands:
            slots?.commands ?? (inertCommands ? <CanvasCommandRail inertCommands /> : undefined),
        }}
        commands={mergedCommands}
        applyElements={lightApplyElements}
        applyElementsNonce={applyElementsNonce}
        applyFiles={applyFiles}
        applyRemoveElementIds={applyRemoveElementIds}
        askBusy={heliosBusy}
        onLearnerWaitChange={
          onLearnerWaitChange
            ? (wait) =>
                onLearnerWaitChange({
                  canvasLoading: wait.canvasLoading,
                  waitingForXaiReply: wait.waitingForAskReply,
                })
            : undefined
        }
        dictateTranscript={dictateTranscript}
        getLiveTranscript={getLiveTranscript}
        onDictateActive={onDictateActive}
        viewModeEnabled={viewModeEnabled}
        liveCanvasChrome={liveCanvasChrome}
        replaceScene={replaceScene as UnsysCanvasScene | null}
        replaceSceneNonce={replaceSceneNonce}
      />
  );

  return (
    <div
      ref={hostRef}
      data-unsys-canvas-host=""
      className="relative h-full min-h-0 w-full overflow-hidden"
    >
      {restrictBuiltinCatalog ? (
        <SelectedToolsCanvasFrame hideCommandsTab={!configHasSelectedPowerTools(commandsConfig)}>
          {canvas}
        </SelectedToolsCanvasFrame>
      ) : (
        canvas
      )}
      <SessionPowLogOverlay />
    </div>
  );
}
