"use client";

import type { ReactNode } from "react";
import {
  LTI_BTN,
  LTI_BTN_SECONDARY,
  LTI_HINT,
} from "@/components/lti/lti-deep-link-chrome";
import {
  canvasWorkIsReady,
  canvasWorkStatusLabel,
  type ActivityCanvasWorkKind,
  type ActivityCanvasWorkState,
} from "@/lib/activity-editor/draft";

export function CanvasStatusCard({
  kind,
  work,
  href,
  blocked,
  onOpen,
  onRedo,
  onRemove,
  extra,
}: {
  kind: ActivityCanvasWorkKind;
  work: ActivityCanvasWorkState;
  href: string;
  blocked?: boolean;
  onOpen: () => void;
  onRedo: () => void;
  onRemove: () => void;
  extra?: ReactNode;
}) {
  const ready = canvasWorkIsReady(work);
  const status = canvasWorkStatusLabel(work, kind);
  const title = kind === "board" ? "Prepare the canvas" : "Reference solution";
  return (
    <div
      className="space-y-3 border border-[var(--lti-border)] p-3"
      data-activity-canvas-status={kind}
      data-activity-canvas-status-state={work.status}
    >
      <div>
        <p className="text-sm">{title}</p>
        <p className={`${LTI_HINT} mt-1`} data-activity-canvas-status-label="">
          {status}
        </p>
      </div>
      {extra}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={LTI_BTN} onClick={onOpen} data-activity-canvas-open={kind}>
          Open
        </button>
        {ready ? (
          <>
            <button
              type="button"
              className={LTI_BTN_SECONDARY}
              onClick={onRedo}
              data-activity-canvas-redo={kind}
            >
              Redo
            </button>
            <button
              type="button"
              className={LTI_BTN_SECONDARY}
              onClick={onRemove}
              data-activity-canvas-remove={kind}
            >
              Remove
            </button>
          </>
        ) : null}
      </div>
      {blocked ? (
        <p className={LTI_HINT} data-activity-canvas-popup-blocked="">
          The browser blocked the new tab.{" "}
          <a className="underline underline-offset-2" href={href} target="_blank" rel="noreferrer">
            Open it from this link
          </a>
          .
        </p>
      ) : work.status === "open" ? (
        <p className={LTI_HINT}>
          Finish in the other tab, or{" "}
          <a className="underline underline-offset-2" href={href} target="_blank" rel="noreferrer">
            reopen it
          </a>
          .
        </p>
      ) : null}
    </div>
  );
}
