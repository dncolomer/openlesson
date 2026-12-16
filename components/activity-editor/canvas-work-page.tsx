"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import { UnsysCanvas } from "unsys-canvas";
import type { UnsysCanvasEvent, UnsysCanvasScene } from "unsys-canvas";
import "unsys-canvas/styles.css";
import {
  LTI_BTN,
  LTI_BTN_SECONDARY,
  LTI_HINT,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";
import { useHostedAppearance } from "@/components/hosted-appearance-shell";
import { activityEditorApiPath, activityEditorPath } from "@/lib/activity-editor/paths";
import {
  liveCanvasItemCount,
  parseActivityEditorDraftPayload,
  type ActivityCanvasWorkKind,
  type ActivityEditorDraftPayload,
} from "@/lib/activity-editor/draft";
import {
  activityEditorSyncMessage,
  publishActivityEditorSync,
} from "@/lib/activity-editor/sync";
import {
  sessionSidebarStyleToUnsysCanvasStyle,
  unsysCanvasInkChrome,
} from "@/lib/unsys-canvas/unsys-canvas-style";
import { UnsysCanvasPowAdapter } from "@/lib/unsys-canvas/unsys-canvas-pow-adapter";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";
import { openCanvasScene } from "@/lib/work-canvas/work-canvas-open-scene";
import type { IleWorkCanvasPowEvent } from "@/lib/work-canvas/work-canvas-pow";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";

const EMPTY_SCENE = { elements: [], appState: {}, files: {} };

function formatRemaining(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function ActivityCanvasWorkPage({
  draftToken,
  kind,
  initialDraft,
}: {
  draftToken: string;
  kind: ActivityCanvasWorkKind;
  initialDraft: ActivityEditorDraftPayload;
}) {
  const startedAt = useRef(Date.now());
  const liveRef = useRef<IleWorkCanvasScene>(
    parseFlowOpeningCanvasScene(
      kind === "board" ? initialDraft.board.scene : initialDraft.reference.scene,
    ) || (EMPTY_SCENE as IleWorkCanvasScene),
  );
  const actionsRef = useRef<IleWorkCanvasPowEvent[]>(
    kind === "reference" ? [...(initialDraft.reference.actions ?? [])] : [],
  );
  const adapterRef = useRef(new UnsysCanvasPowAdapter());
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [now, setNow] = useState(Date.now());
  const { appearance, style } = useHostedAppearance();
  const packageStyle = useMemo(
    () => sessionSidebarStyleToUnsysCanvasStyle(style, appearance),
    [appearance, style],
  );
  const inkChrome = useMemo(
    () => unsysCanvasInkChrome(packageStyle.canvas, appearance),
    [appearance, packageStyle],
  );
  const openedScene = useMemo(
    () => openCanvasScene(liveRef.current, true, inkChrome),
    [inkChrome],
  );
  const limitMinutes =
    kind === "reference"
      ? initialDraft.reference.durationMinutes ||
        (initialDraft.durationMinutes ? Number(initialDraft.durationMinutes) : null)
      : null;

  useEffect(() => {
    adapterRef.current.reset(liveRef.current);
  }, []);

  useEffect(() => {
    void fetch(activityEditorApiPath(draftToken), {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        [kind]: { status: "open" },
      }),
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) return;
        const draft = parseActivityEditorDraftPayload(payload.draft);
        publishActivityEditorSync(
          activityEditorSyncMessage({
            draftToken,
            revision: draft.revision,
            event: "updated",
          }),
        );
      })
      .catch(() => undefined);
  }, [draftToken, kind]);

  useEffect(() => {
    if (!limitMinutes) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [limitMinutes]);

  const remaining = useMemo(() => {
    if (!limitMinutes) return null;
    const total = limitMinutes * 60;
    return Math.max(0, total - Math.round((now - startedAt.current) / 1000));
  }, [limitMinutes, now]);

  const persist = useCallback(
    async (mode: "save" | "discard") => {
      setBusy(true);
      setMessage("");
      try {
        const elapsedSeconds = Math.max(0, Math.round((Date.now() - startedAt.current) / 1000));
        const scene = mode === "save" ? liveRef.current : null;
        const itemCount = mode === "save" ? liveCanvasItemCount(scene) : 0;
        const body =
          mode === "save"
            ? {
                [kind]: {
                  status: "saved",
                  scene,
                  actions: kind === "reference" ? actionsRef.current : [],
                  itemCount,
                  elapsedSeconds,
                  durationMinutes: limitMinutes,
                  updatedAt: new Date().toISOString(),
                },
                ...(kind === "reference" && limitMinutes
                  ? { durationMinutes: String(limitMinutes) }
                  : {}),
              }
            : {
                [kind]: {
                  status: "idle",
                  scene: kind === "board" ? initialDraft.board.scene : initialDraft.reference.scene,
                  actions: kind === "board" ? [] : (initialDraft.reference.actions ?? []),
                  itemCount:
                    kind === "board"
                      ? initialDraft.board.itemCount
                      : initialDraft.reference.itemCount,
                },
              };
        const response = await fetch(activityEditorApiPath(draftToken), {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload?.error?.message || "Could not save");
        }
        const draft = parseActivityEditorDraftPayload(payload.draft);
        publishActivityEditorSync(
          activityEditorSyncMessage({
            draftToken,
            revision: draft.revision,
            event:
              mode === "discard"
                ? "discarded"
                : kind === "board"
                  ? "saved-board"
                  : "saved-reference",
          }),
        );
        if (mode === "save") {
          setDone(true);
          window.setTimeout(() => {
            try {
              window.close();
            } catch {
              // stay on the done screen
            }
          }, 400);
        } else {
          window.location.assign(activityEditorPath(draftToken));
        }
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Could not save");
      } finally {
        setBusy(false);
      }
    },
    [draftToken, initialDraft.board.itemCount, initialDraft.board.scene, initialDraft.reference.actions, initialDraft.reference.itemCount, initialDraft.reference.scene, kind, limitMinutes],
  );

  const terms = useTerms();
  const heading = kind === "board" ? "Prepare the starting board" : "Record your reference solve";
  const kicker = kind === "board" ? terms.boardKicker : terms.referenceKicker;

  if (done) {
    return (
      <main
        className="flex min-h-dvh flex-col bg-[var(--lti-bg)] px-4 py-6"
        data-activity-canvas-work={kind}
        data-activity-canvas-work-done=""
      >
        <p className={LTI_LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">Saved. You can close this tab</h1>
        <p className={`mt-2 ${LTI_HINT}`}>The editor will pick this up automatically.</p>
        <a className={`${LTI_BTN} mt-6 w-fit`} href={activityEditorPath(draftToken)}>
          Back to the editor
        </a>
      </main>
    );
  }

  return (
    <main
      className="flex h-dvh min-h-0 flex-col bg-[var(--lti-bg)]"
      data-activity-canvas-work={kind}
    >
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--lti-border)] px-4 py-3">
        <div className="min-w-0">
          <p className={LTI_LABEL}>Uncertain Systems</p>
          <h1 className="mt-1 font-serif text-xl">{heading}</h1>
          <p className={`${LTI_HINT} mt-1`}>{kicker}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {remaining != null ? (
            <p className="font-mono text-sm" data-activity-canvas-timer="">
              {formatRemaining(remaining)}
            </p>
          ) : kind === "reference" ? (
            <p className="text-sm text-[var(--lti-muted)]">Recording…</p>
          ) : null}
          <button
            type="button"
            className={LTI_BTN}
            disabled={busy}
            data-activity-canvas-save=""
            onClick={() => void persist("save")}
          >
            {busy ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            className={LTI_BTN_SECONDARY}
            disabled={busy}
            onClick={() => void persist("discard")}
            data-activity-canvas-discard=""
          >
            Discard
          </button>
          <a className={LTI_BTN_SECONDARY} href={activityEditorPath(draftToken)}>
            Back to the editor
          </a>
        </div>
      </header>
      {message ? <p className="px-4 py-2 text-sm text-[var(--lti-danger)]">{message}</p> : null}
      <div className="min-h-0 flex-1" data-activity-canvas-host="">
        <UnsysCanvas
          boardId={`activity-${kind}`}
          initialScene={openedScene as UnsysCanvasScene}
          style={packageStyle}
          onSceneChange={(scene) => {
            liveRef.current = scene as IleWorkCanvasScene;
          }}
          onEvent={(events: UnsysCanvasEvent[]) => {
            if (kind !== "reference" || !events.length) return;
            const pow = adapterRef.current.ingest(events, liveRef.current);
            if (pow.length) actionsRef.current = [...actionsRef.current, ...pow];
          }}
          onAsk={async () => ({ text: "" })}
          actor={{ id: "author", label: "Author" }}
        />
      </div>
    </main>
  );
}
