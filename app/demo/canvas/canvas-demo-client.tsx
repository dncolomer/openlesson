"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { ThreeReadingsView } from "@/components/readings/three-readings-view";
import type { RegionDemoTheme } from "@/lib/demo/region-theme";
import type { ThreeReadingsModel } from "@/lib/readings/three-readings";

export function CanvasDemoClient({ model }: { model: ThreeReadingsModel }) {
  const [theme, setTheme] = useState<RegionDemoTheme>("dark");
  return (
    <div
      className="flex max-w-full flex-col overflow-x-hidden bg-[var(--kr-bg)] text-[var(--kr-ink)] max-md:min-h-dvh md:min-h-dvh"
      data-public-knowledge-region-shell=""
      data-region-theme={theme}
      data-demo-canvas=""
    >
      <header className="shrink-0 border-b border-[var(--kr-border)] bg-[var(--kr-surface)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
              Uncertain Systems
            </p>
            <h1 className="text-base font-semibold text-[var(--kr-ink)]">Three readings</h1>
            <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
              Simulated Canvas demo. Stored service distances, not live calls.
            </p>
          </div>
          <div
            className="kr-seg-track inline-flex items-center p-0.5"
            role="group"
            aria-label="Appearance mode"
            data-knowledge-region-theme-toggle=""
          >
            <button
              type="button"
              aria-pressed={theme === "light"}
              aria-label="Light mode"
              className="kr-seg-btn inline-flex min-h-8 items-center gap-1.5 px-2.5 text-xs font-medium"
              data-knowledge-region-theme-option="light"
              onClick={() => setTheme("light")}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden />
              <span>Light</span>
            </button>
            <button
              type="button"
              aria-pressed={theme === "dark"}
              aria-label="Black mode"
              className="kr-seg-btn inline-flex min-h-8 items-center gap-1.5 px-2.5 text-xs font-medium"
              data-knowledge-region-theme-option="dark"
              onClick={() => setTheme("dark")}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden />
              <span>Black</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-6">
        <ThreeReadingsView model={model} />
      </main>
    </div>
  );
}
