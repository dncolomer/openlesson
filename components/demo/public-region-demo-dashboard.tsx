"use client";

import { useMemo, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";
import type { DemoTabId } from "@/lib/demo/region-analytics";
import type { RegionDemoTheme } from "@/lib/demo/region-theme";
import { presentThreeReadingsFromRegion } from "@/lib/readings/three-readings";
import { ThreeReadingsView } from "@/components/readings/three-readings-view";

export function PublicRegionDemoDashboard({
  details,
  theme,
  selectedIdentityKey,
  onThemeChange,
  onSelectLearner,
}: {
  details: KnowledgeRegionDetails;
  activeTab?: DemoTabId;
  theme: RegionDemoTheme;
  aiUseThreshold?: number;
  selectedIdentityKey: string;
  onSelectTab?: (tab: DemoTabId) => void;
  onThemeChange: (next: RegionDemoTheme) => void;
  onAiUseThresholdChange?: (next: number) => void;
  onSelectLearner: (identityKey: string) => void;
  onOpenPolarAiUseMap?: () => void;
  onOpenLearnerOnMap?: (identityKey: string) => void;
  regionMapSlot?: ReactNode;
}) {
  const model = useMemo(
    () => presentThreeReadingsFromRegion(details, selectedIdentityKey),
    [details, selectedIdentityKey],
  );

  return (
    <div
      className="flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col overflow-x-hidden md:overflow-hidden"
      data-demo-dashboard=""
      data-three-readings-demo=""
    >
      <header className="shrink-0 border-b border-[var(--kr-border)] bg-[var(--kr-surface)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 sm:px-6">
          <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="h-6 w-[3px] shrink-0 rounded-full bg-[var(--kr-gold)]"
                aria-hidden
              />
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]">
                  Uncertain Systems
                </p>
                <h1 className="min-w-0 max-w-full whitespace-normal break-words text-base font-semibold leading-tight text-[var(--kr-ink)] sm:text-[17px]">
                  Three readings
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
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
                  className="kr-seg-btn inline-flex min-h-8 items-center gap-1.5 px-2.5 text-xs font-medium max-md:min-h-11 touch-manipulation"
                  data-knowledge-region-theme-option="light"
                  onClick={() => onThemeChange("light")}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  aria-pressed={theme === "dark"}
                  aria-label="Black mode"
                  className="kr-seg-btn inline-flex min-h-8 items-center gap-1.5 px-2.5 text-xs font-medium max-md:min-h-11 touch-manipulation"
                  data-knowledge-region-theme-option="dark"
                  onClick={() => onThemeChange("dark")}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden />
                  <span>Black</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 min-w-0 w-full max-w-[1440px] flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5 md:overflow-auto">
        <ThreeReadingsView model={model} onSelectPerson={onSelectLearner} />
      </div>
    </div>
  );
}
