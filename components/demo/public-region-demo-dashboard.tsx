"use client";

import { useMemo, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";
import {
  DEMO_TABS,
  presentDemoOverviewSummary,
  publicDemoRegionTitle,
  type DemoTabId,
} from "@/lib/demo/region-analytics";
import type { RegionDemoTheme } from "@/lib/demo/region-theme";
import { KnowledgeRegionClassDrift } from "@/components/product-flow/knowledge-region-class-drift";
import { DemoOverview } from "@/components/demo/demo-overview";
import { DemoApproaches } from "@/components/demo/demo-approaches";
import { DemoAiUse } from "@/components/demo/demo-ai-use";
import { DemoLearnerPaths } from "@/components/demo/demo-learner-paths";

export function PublicRegionDemoDashboard({
  details,
  activeTab,
  theme,
  aiUseThreshold,
  selectedIdentityKey,
  onSelectTab,
  onThemeChange,
  onAiUseThresholdChange,
  onSelectLearner,
  onOpenPolarAiUseMap,
  onOpenLearnerOnMap,
  regionMapSlot,
}: {
  details: KnowledgeRegionDetails;
  activeTab: DemoTabId;
  theme: RegionDemoTheme;
  aiUseThreshold: number;
  selectedIdentityKey: string;
  onSelectTab: (tab: DemoTabId) => void;
  onThemeChange: (next: RegionDemoTheme) => void;
  onAiUseThresholdChange: (next: number) => void;
  onSelectLearner: (identityKey: string) => void;
  onOpenPolarAiUseMap: () => void;
  onOpenLearnerOnMap: (identityKey: string) => void;
  regionMapSlot: ReactNode;
}) {
  const title = publicDemoRegionTitle(details.regionPath, details.name);
  const summary = useMemo(
    () => presentDemoOverviewSummary(details, aiUseThreshold),
    [details, aiUseThreshold],
  );
  const tabs = useMemo(
    () =>
      DEMO_TABS.filter((tab) => {
        if (tab.id === "drift" && !details.classDrift) return false;
        if (tab.id === "ai_use" && !details.aiUseClusters?.length) return false;
        return true;
      }),
    [details.aiUseClusters?.length, details.classDrift],
  );

  return (
    <div
      className="flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col overflow-x-hidden md:overflow-hidden"
      data-demo-dashboard=""
    >
      {/* Top analytics navigation header (Mockup A) */}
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
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden rounded-full bg-[var(--kr-surface-subtle)] px-2.5 py-1 font-mono text-[11px] text-[var(--kr-ink-secondary)] sm:inline-flex">
                Cohort: {summary.cohortCount} learners
              </span>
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

          {/* Horizontal underline tabs */}
          <nav
            className="-mb-px flex items-center gap-1 overflow-x-auto sm:gap-5"
            role="tablist"
            aria-label="Class overview views"
            data-knowledge-region-view=""
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className="kr-nav-tab shrink-0 px-2 py-2.5 text-[13px] font-medium max-md:min-h-11 sm:px-0.5"
                  data-knowledge-region-view-option={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main view stage */}
      <div className="mx-auto flex min-h-0 min-w-0 w-full max-w-[1440px] flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5 md:overflow-hidden">
        {activeTab === "overview" ? (
          <DemoOverview summary={summary} theme={theme} onNavigate={onSelectTab} />
        ) : activeTab === "drift" && details.classDrift ? (
          <div className="kr-card flex min-h-0 flex-1 flex-col overflow-hidden">
            <KnowledgeRegionClassDrift series={details.classDrift} theme={theme} />
          </div>
        ) : activeTab === "approaches" ? (
          <DemoApproaches
            approaches={summary.approaches}
            driftView={summary.driftView}
            onSelectLearner={(identity) => {
              onSelectLearner(identity);
              onSelectTab("paths");
            }}
            onOpenMap={() => onSelectTab("map")}
          />
        ) : activeTab === "ai_use" ? (
          <DemoAiUse
            summary={summary.aiUse}
            theme={theme}
            onThresholdChange={onAiUseThresholdChange}
            onSelectLearner={(identity) => {
              onSelectLearner(identity);
              onSelectTab("paths");
            }}
            onOpenPolarMap={onOpenPolarAiUseMap}
          />
        ) : activeTab === "paths" ? (
          <DemoLearnerPaths
            paths={summary.learnerPaths}
            selectedIdentityKey={selectedIdentityKey}
            theme={theme}
            onSelectIdentity={onSelectLearner}
            onOpenOnMap={onOpenLearnerOnMap}
          />
        ) : (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            {regionMapSlot}
          </div>
        )}
      </div>
    </div>
  );
}
