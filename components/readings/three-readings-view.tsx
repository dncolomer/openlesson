"use client";

import { Brain, Layers, Sparkles, Target } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  AiUseGroupCards,
  BloomTaxonomyView,
  DistanceHistogram,
  FamilyDistribution,
  MentalModelMaturityBars,
  SkillsModelUnlock,
} from "@/components/readings/readings-charts";
import {
  distanceBandForValue,
  formatDistanceBandRange,
  treeStepsMeaning,
} from "@/lib/readings/distance-bands";
import {
  classDistanceStatusCopy,
  classUncertaintyTreeStatusCopy,
  formatProximity,
  formatStoredDistance,
  mentalModelBandLabel,
  type ThreeReadingsModel,
} from "@/lib/readings/three-readings";
import {
  MENTAL_MODEL_MATURITY_DEFINITIONS,
  mentalModelValueBand,
} from "@/lib/readings/v4-axes";
import {
  THREE_READING_TABS,
  threeReadingTabFromKey,
  type ThreeReadingTabId,
} from "@/lib/readings/three-readings-tabs";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";
const CARD = "kr-card rounded-none p-5 sm:p-6";

function peopleLine(count: number): string {
  return count === 1 ? "1 person" : `${count} people`;
}

function DistanceMeaning({
  value,
  title,
}: {
  value: number | null;
  title: string;
}) {
  const band = distanceBandForValue(value);
  return (
    <div data-reference-metric={title}>
      <dt className="text-[var(--kr-ink-muted)]">{title}</dt>
      <dd className="mt-0.5 text-sm font-medium text-[var(--kr-ink)]">{band ? band.label : "Not yet"}</dd>
      <p className="mt-0.5 font-mono text-[11px] text-[var(--kr-ink-muted)]">
        {formatStoredDistance(value)}
        {band ? ` · ${formatDistanceBandRange(band)}` : ""}
      </p>
    </div>
  );
}

function ReadingTabIcon({ id }: { id: ThreeReadingTabId }) {
  const props = {
    "aria-hidden": true as const,
    className: "size-5 shrink-0",
    strokeWidth: 1.75,
  };
  if (id === "reference") return <Target {...props} data-three-readings-tab-icon="reference" />;
  if (id === "maturity") return <Brain {...props} data-three-readings-tab-icon="maturity" />;
  if (id === "work") return <Layers {...props} data-three-readings-tab-icon="work" />;
  return <Sparkles {...props} data-three-readings-tab-icon="ai" />;
}

export function ThreeReadingsView({ model }: { model: ThreeReadingsModel }) {
  const { classView } = model;
  const reference = classView.reference;
  const baseId = useId();
  const [active, setActive] = useState<ThreeReadingTabId>("reference");
  const tabRefs = useRef<Partial<Record<ThreeReadingTabId, HTMLButtonElement | null>>>({});

  function selectTab(id: ThreeReadingTabId) {
    setActive(id);
    tabRefs.current[id]?.focus();
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, id: ThreeReadingTabId) {
    const next = threeReadingTabFromKey(id, event.key);
    if (!next) return;
    event.preventDefault();
    selectTab(next);
  }

  const panels: Record<ThreeReadingTabId, ReactNode> = {
    reference: (
      <>
        <p className={LABEL}>Reading 1</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">Reference Proximity</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          Cosine proximity to the reference path, and Uncertainty reduction.
        </p>

        <div className="mt-6" data-three-readings-reference-embeddings="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Distance to the reference embeddings</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{classDistanceStatusCopy(reference)}</p>
          {(() => {
            const band = distanceBandForValue(reference.medianDistance);
            return (
              <>
                <p className="mt-4 text-3xl text-[var(--kr-ink)]" data-three-readings-distance-label="">
                  {band ? band.label : "Not yet"}
                </p>
                <p className="mt-1 font-mono text-sm text-[var(--kr-ink-muted)]" data-three-readings-distance-value="">
                  {formatStoredDistance(reference.medianDistance)}
                  {band ? ` · ${formatDistanceBandRange(band)}` : ""}
                </p>
              </>
            );
          })()}
          <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
            Group median of stored distances. Lower distance is closer. Cosine proximity is 1 minus
            that stored distance.
            {reference.storedDistanceCount > 0
              ? ` ${peopleLine(reference.storedDistanceCount)} have a stored distance.`
              : ""}
          </p>
          <p className="mt-2 font-mono text-sm text-[var(--kr-ink-muted)]" data-reference-proximity="">
            Median cosine proximity{" "}
            {formatProximity(
              reference.medianDistance == null ? null : 1 - reference.medianDistance,
            )}
          </p>
          <DistanceHistogram values={model.people.map((row) => row.distance.value)} />
          {reference.uncertainCount > 0 && reference.readyCount === 0 ? (
            <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">Generated reference</p>
          ) : null}
        </div>

        <div className="mt-6" data-three-readings-uncertainty-tree="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Uncertainty reduction</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
            How efficiently the group reduces uncertainty compared with the expected path, from active inference.
          </p>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{classUncertaintyTreeStatusCopy(reference)}</p>
          {reference.treeStoredCount > 0 ? (
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <DistanceMeaning title="Path distance" value={reference.medianTreeDistance} />
              <DistanceMeaning title="Extra path cost" value={reference.medianTreeExcess} />
              <div data-reference-metric="Steps">
                <dt className="text-[var(--kr-ink-muted)]">Steps</dt>
                <dd className="mt-0.5 text-sm font-medium text-[var(--kr-ink)]">
                  {treeStepsMeaning(reference.medianTreeSteps)}
                </dd>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--kr-ink-muted)]">
                  {reference.medianTreeSteps == null ? "Not yet" : String(reference.medianTreeSteps)}
                </p>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">Not yet</p>
          )}
        </div>
      </>
    ),
    maturity: (
      <>
        <p className={LABEL}>Reading 2</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">Mental Model Maturity</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          A [0, 1] reading with a matching band: Uncertain (no stable model yet), Partial
          (isolated pieces), Connected (linked across steps), Coherent (unified coherent model).
        </p>
        {(() => {
          const valueBand = mentalModelValueBand(classView.maturity.medianValue);
          const band = mentalModelBandLabel(valueBand);
          const definition = valueBand ? MENTAL_MODEL_MATURITY_DEFINITIONS[valueBand] : null;
          return (
            <>
              <p className="mt-4 text-3xl text-[var(--kr-ink)]" data-mental-model-band="">
                {band}
              </p>
              <p className="mt-1 font-mono text-sm text-[var(--kr-ink-muted)]">
                {classView.maturity.medianValue == null
                  ? "Not yet"
                  : classView.maturity.medianValue.toFixed(3)}
                {definition ? ` · ${definition}` : ""}
              </p>
            </>
          );
        })()}
        <div className="mt-4">
          <MentalModelMaturityBars summary={classView.maturity} />
        </div>
      </>
    ),
    work: (
      <>
        <p className={LABEL}>Reading 4</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">Skills Model</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          SOLO, Bloom, DOK, and Dreyfus across 3 or more sessions for that person.
        </p>
        <SkillsModelUnlock reading={classView.skillsModel} />
        {classView.skillsModel.readyCount > 0 ? (
          <div className="mt-4 space-y-4">
            <BloomTaxonomyView
              family={
                classView.skillsModel.families.find((row) => row.id === "bloom") ?? {
                  id: "bloom",
                  label: "Bloom",
                  types: [],
                  storedCount: 0,
                  uncertainCount: 0,
                }
              }
            />
            {classView.skillsModel.families
              .filter((row) => row.id !== "bloom")
              .map((family) => (
                <FamilyDistribution key={family.id} family={family} />
              ))}
          </div>
        ) : null}
      </>
    ),
    ai: (
      <>
        <p className={LABEL}>Reading 3</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">AI use</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          Three groups of AI use. Each card is a separate reading: how AI was used, when it entered, and how output was treated.
        </p>
        <div className="mt-4">
          <AiUseGroupCards families={classView.aiUse} />
        </div>
      </>
    ),
  };

  return (
    <div className="flex min-h-0 flex-col gap-6" data-three-readings="" data-three-readings-class="">
      <section className={CARD} data-three-readings-tabs="">
        <div
          className="overflow-x-auto"
          role="tablist"
          aria-label="Group readings"
          data-three-readings-tablist=""
        >
          {THREE_READING_TABS.map((tab) => {
            const selected = tab.id === active;
            const tabId = `${baseId}-tab-${tab.id}`;
            const panelId = `${baseId}-panel-${tab.id}`;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={tabId}
                aria-controls={panelId}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                data-three-readings-tab={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                onClick={() => selectTab(tab.id)}
                onKeyDown={(event) => onTabKeyDown(event, tab.id)}
                className="three-readings-tab min-w-0"
              >
                <ReadingTabIcon id={tab.id} />
                <span className="min-w-0 text-center">
                  <span className="block truncate text-sm font-medium leading-tight">{tab.label}</span>
                  <span className="mt-0.5 hidden truncate text-[11px] leading-tight text-current/70 sm:block">
                    {tab.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {THREE_READING_TABS.map((tab) => {
          const selected = tab.id === active;
          const tabId = `${baseId}-tab-${tab.id}`;
          const panelId = `${baseId}-panel-${tab.id}`;
          const panelAttr =
            tab.id === "reference"
              ? { "data-three-readings-distance": "" }
              : tab.id === "maturity"
                ? { "data-three-readings-maturity": "" }
                : tab.id === "work"
                  ? { "data-three-readings-work": "" }
                  : { "data-three-readings-ai": "" };
          return (
            <div
              key={tab.id}
              role="tabpanel"
              id={panelId}
              aria-labelledby={tabId}
              hidden={!selected}
              tabIndex={0}
              data-three-readings-tabpanel={tab.id}
              className="mt-5 min-w-0"
              {...panelAttr}
            >
              {panels[tab.id]}
            </div>
          );
        })}
      </section>
    </div>
  );
}
