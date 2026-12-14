"use client";

import { useEffect, useRef, type ReactNode } from "react";

const SELECTED_TOOLS_CSS = `
[data-unsys-canvas-selected-tools-only] [data-unsys-canvas-commands] > div:has([data-unsys-canvas-command]) {
  display: none !important;
}
[data-unsys-canvas-hide-commands-tab] [data-unsys-canvas-guide-tab="commands"] {
  display: none !important;
}
[data-unsys-canvas-hide-commands-tab] [data-unsys-canvas-commands] {
  display: none !important;
}
`;

function activateFallbackTab(root: HTMLElement) {
  const selected = root.querySelector("[data-unsys-canvas-guide-tab][aria-selected='true']");
  if (selected?.getAttribute("data-unsys-canvas-guide-tab") !== "commands") return;
  const next = root.querySelector<HTMLButtonElement>(
    "[data-unsys-canvas-guide-tab='submit'], [data-unsys-canvas-guide-tab='help']",
  );
  next?.click();
}

/**
 * unsys-canvas 0.6.0 always paints the full builtin Commands catalog.
 * Host CSS hides those tiles so only teacher-selected extended commands remain.
 */
export function SelectedToolsCanvasFrame({
  hideCommandsTab,
  children,
}: {
  hideCommandsTab: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !hideCommandsTab) return;
    activateFallbackTab(root);
    const observer = new MutationObserver(() => activateFallbackTab(root));
    observer.observe(root, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-selected"],
      childList: true,
    });
    return () => observer.disconnect();
  }, [hideCommandsTab]);

  return (
    <div
      ref={ref}
      className="h-full min-h-0 w-full"
      data-unsys-canvas-selected-tools-only=""
      data-unsys-canvas-hide-commands-tab={hideCommandsTab ? "" : undefined}
    >
      <style>{SELECTED_TOOLS_CSS}</style>
      {children}
    </div>
  );
}
