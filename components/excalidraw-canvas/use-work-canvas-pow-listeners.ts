"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  KeystrokeCadenceTracker,
  type KeystrokeTargetKind,
} from "@/lib/pow-models/keystroke-cadence";
import {
  buildIleWorkCanvasAttentionPowEvent,
  buildIleWorkCanvasHistoryPowEvent,
  buildIleWorkCanvasKeystrokeCadencePowEvent,
  buildIleWorkCanvasPastePowEvent,
  type IleWorkCanvasPowEvent,
} from "@/lib/work-canvas/work-canvas-pow";

const MODIFIER_ONLY_KEYS = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
  "NumLock",
  "ScrollLock",
  "Fn",
]);

function classifyKeystrokeTarget(target: EventTarget | null): KeystrokeTargetKind | null {
  if (!(target instanceof HTMLElement)) return null;
  if (target.closest("[data-canvas-prompt-bar]")) return "prompt_bar";
  if (target.tagName === "TEXTAREA" || target.tagName === "INPUT" || target.isContentEditable) {
    if (target.closest(".excalidraw")) return "canvas_text";
    return "other";
  }
  return null;
}

/**
 * Captures Digital Canvas PoW Model v1 browser-level behavioral events:
 * - clipboard `paste` (MIME types + text length + file count only — never content)
 * - `undo` / `redo` shortcuts
 * - `keystroke_cadence` timing bursts (never key values or typed characters)
 * - `window_focus`, `window_blur`, and `visibility_change` (tab switches)
 */
export function useWorkCanvasPowListeners(input: {
  enabled: boolean;
  hostRef: RefObject<HTMLElement | null>;
  emit: (events: IleWorkCanvasPowEvent[]) => void;
}) {
  const { enabled, hostRef, emit } = input;
  const emitRef = useRef(emit);
  emitRef.current = emit;

  useEffect(() => {
    if (!enabled) return;

    const cadence = new KeystrokeCadenceTracker({
      onBurst: (burst) => {
        emitRef.current([buildIleWorkCanvasKeystrokeCadencePowEvent(burst)]);
      },
    });

    const onKeyDown = (event: KeyboardEvent) => {
      const host = hostRef.current;
      if (host && event.target instanceof Node && !host.contains(event.target)) {
        return;
      }

      const mod = event.metaKey || event.ctrlKey;
      const keyLower = (event.key || "").toLowerCase();

      if (mod && !event.altKey) {
        if (keyLower === "z") {
          const action = event.shiftKey ? "redo" : "undo";
          emitRef.current([buildIleWorkCanvasHistoryPowEvent(action, "keyboard")]);
          return;
        }
        if (event.ctrlKey && !event.metaKey && !event.shiftKey && keyLower === "y") {
          emitRef.current([buildIleWorkCanvasHistoryPowEvent("redo", "keyboard")]);
          return;
        }
        return;
      }

      if (event.repeat || MODIFIER_ONLY_KEYS.has(event.key)) return;
      const targetKind = classifyKeystrokeTarget(event.target);
      if (!targetKind) return;

      cadence.recordKey({
        isBackspaceOrDelete: event.key === "Backspace" || event.key === "Delete",
        targetKind,
      });
    };

    const onPaste = (event: ClipboardEvent) => {
      const host = hostRef.current;
      if (host && event.target instanceof Node && !host.contains(event.target)) {
        return;
      }
      const clipboard = event.clipboardData;
      const types = clipboard ? Array.from(clipboard.types ?? []) : [];
      const plain = clipboard?.getData("text/plain") ?? "";
      const textLength = types.includes("text/plain") ? plain.length : null;
      const files = clipboard?.files;
      const fileCount = files ? files.length : 0;
      const hasImage =
        types.some((t) => t.toLowerCase().startsWith("image/")) ||
        Boolean(files && Array.from(files).some((f) => f.type.startsWith("image/")));

      emitRef.current([
        buildIleWorkCanvasPastePowEvent({
          contentTypes: types,
          textLength,
          fileCount,
          hasImage,
        }),
      ]);
    };

    const onFocus = () => {
      emitRef.current([buildIleWorkCanvasAttentionPowEvent({ kind: "window_focus" })]);
    };

    const onBlur = () => {
      cadence.flush();
      emitRef.current([buildIleWorkCanvasAttentionPowEvent({ kind: "window_blur" })]);
    };

    const onVisibilityChange = () => {
      const state = document.visibilityState === "hidden" ? "hidden" : "visible";
      if (state === "hidden") cadence.flush();
      emitRef.current([
        buildIleWorkCanvasAttentionPowEvent({
          kind: "visibility_change",
          visibilityState: state,
        }),
      ]);
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("paste", onPaste, true);
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cadence.dispose();
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("paste", onPaste, true);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, hostRef]);
}
