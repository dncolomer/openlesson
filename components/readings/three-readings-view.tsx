"use client";

import { DistanceHistogram, FamilyDistribution } from "@/components/readings/readings-charts";
import {
  classDistanceStatusCopy,
  classUncertaintyTreeStatusCopy,
  formatStoredDistance,
  type ThreeReadingsModel,
} from "@/lib/readings/three-readings";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";
const CARD = "kr-card rounded-none p-5 sm:p-6";

function peopleLine(count: number): string {
  return count === 1 ? "1 person" : `${count} people`;
}

export function ThreeReadingsView({ model }: { model: ThreeReadingsModel }) {
  const { classView } = model;
  const reference = classView.reference;
  return (
    <div className="flex min-h-0 flex-col gap-6" data-three-readings="" data-three-readings-class="">
      <section className={CARD} data-three-readings-class-summary="">
        <p className={LABEL}>Group</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">{model.title}</h2>
        {model.subtitle ? (
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{model.subtitle}</p>
        ) : null}
        <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
          {peopleLine(reference.sessionCount)}. Engine: {model.engineName}.
        </p>
        {model.simulated ? (
          <p className="mt-2 text-xs text-[var(--kr-ink-muted)]" data-three-readings-simulated="">
            Simulated sessions are labelled and never mixed into live results.
          </p>
        ) : null}
        {reference.sessionCount === 0 ? (
          <p className="mt-4 text-sm text-[var(--kr-ink-secondary)]" data-three-readings-empty="">
            Not yet
          </p>
        ) : null}
      </section>

      <section className={CARD} data-three-readings-distance="">
        <p className={LABEL}>Reading 1</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">Reference</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          Distance to the reference embeddings, and Uncertainty reduction.
        </p>

        <div className="mt-6" data-three-readings-reference-embeddings="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Distance to the reference embeddings</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{classDistanceStatusCopy(reference)}</p>
          <p className="mt-4 font-mono text-3xl text-[var(--kr-ink)]" data-three-readings-distance-value="">
            {formatStoredDistance(reference.medianDistance)}
          </p>
          <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
            Group median of stored distances.
            {reference.storedDistanceCount > 0
              ? ` ${peopleLine(reference.storedDistanceCount)} have a stored distance.`
              : ""}
          </p>
          <DistanceHistogram values={model.people.map((row) => row.distance.value)} />
          {reference.uncertainCount > 0 && reference.readyCount === 0 ? (
            <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">Uncertain</p>
          ) : null}
        </div>

        <div className="mt-6" data-three-readings-uncertainty-tree="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Uncertainty reduction</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
            How efficiently the group reduces uncertainty compared with the expected path, from active inference.
          </p>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{classUncertaintyTreeStatusCopy(reference)}</p>
          {reference.treeStoredCount > 0 ? (
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[var(--kr-ink-muted)]">Distance</dt>
                <dd className="font-mono text-[var(--kr-ink)]">
                  {formatStoredDistance(reference.medianTreeDistance)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--kr-ink-muted)]">Excess</dt>
                <dd className="font-mono text-[var(--kr-ink)]">
                  {formatStoredDistance(reference.medianTreeExcess)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--kr-ink-muted)]">Steps</dt>
                <dd className="font-mono text-[var(--kr-ink)]">
                  {reference.medianTreeSteps == null ? "Not yet" : String(reference.medianTreeSteps)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">Not yet</p>
          )}
        </div>
      </section>

      <section className={CARD} data-three-readings-work="">
        <p className={LABEL}>Reading 2</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">Skills</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          Recognised taxonomies: SOLO, Bloom, Webb DOK, and Dreyfus. Bars show how many people sit in each type.
        </p>
        <div className="mt-4">
          {classView.workDevelops.map((family) => (
            <FamilyDistribution key={family.id} family={family} />
          ))}
        </div>
      </section>

      <section className={CARD} data-three-readings-ai="">
        <p className={LABEL}>Reading 3</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">AI use</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          How AI was used, when it entered the work, and how the learner treated AI output. Bars show how many people sit in each type.
        </p>
        <div className="mt-4">
          {classView.aiUse.map((family) => (
            <FamilyDistribution key={family.id} family={family} />
          ))}
        </div>
      </section>
    </div>
  );
}
