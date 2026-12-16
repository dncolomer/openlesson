"use client";

import {
  classDistanceStatusCopy,
  classUncertaintyTreeStatusCopy,
  formatStoredDistance,
  type ClassFamilySummary,
  type ThreeReadingsModel,
} from "@/lib/readings/three-readings";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";
const CARD = "kr-card rounded-none p-5 sm:p-6";

function sessionLine(count: number): string {
  return count === 1 ? "1 session" : `${count} sessions`;
}

function FamilyBlock({ family }: { family: ClassFamilySummary }) {
  return (
    <div className="border-t border-[var(--kr-border)] py-3 first:border-t-0 first:pt-0" data-three-readings-family={family.id}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-[var(--kr-ink)]">{family.label}</p>
        <p className="text-sm text-[var(--kr-ink-secondary)]">
          {family.storedCount === 0 ? "Not yet" : sessionLine(family.storedCount)}
        </p>
      </div>
      {family.types.length === 0 ? (
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">Not yet</p>
      ) : (
        <ul className="mt-2 space-y-1 text-sm text-[var(--kr-ink-secondary)]">
          {family.types.map((row) => (
            <li key={row.id} className="flex justify-between gap-3" data-three-readings-type={row.id}>
              <span>{row.label}</span>
              <span className="font-mono text-[var(--kr-ink)]">{row.count}</span>
            </li>
          ))}
        </ul>
      )}
      {family.uncertainCount > 0 ? (
        <p className="mt-1 text-xs text-[var(--kr-ink-muted)]">Uncertain · {family.uncertainCount}</p>
      ) : null}
    </div>
  );
}

export function ThreeReadingsView({ model }: { model: ThreeReadingsModel }) {
  const { classView } = model;
  const reference = classView.reference;
  return (
    <div className="flex min-h-0 flex-col gap-6" data-three-readings="" data-three-readings-class="">
      <section className={CARD} data-three-readings-class-summary="">
        <p className={LABEL}>Class</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">{model.title}</h2>
        {model.subtitle ? (
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{model.subtitle}</p>
        ) : null}
        <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
          {sessionLine(reference.sessionCount)}. Engine: {model.engineName}.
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
          Closeness to the reference solution. Two metrics: distance to the reference embeddings, and Uncertainty reduction.
        </p>

        <div className="mt-6" data-three-readings-reference-embeddings="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Distance to the reference embeddings</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{classDistanceStatusCopy(reference)}</p>
          <p className="mt-4 font-mono text-3xl text-[var(--kr-ink)]" data-three-readings-distance-value="">
            {formatStoredDistance(reference.medianDistance)}
          </p>
          <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">
            Class median of stored distances.
            {reference.storedDistanceCount > 0
              ? ` ${sessionLine(reference.storedDistanceCount)} have a stored distance.`
              : ""}
          </p>
          {reference.uncertainCount > 0 && reference.readyCount === 0 ? (
            <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">Uncertain</p>
          ) : null}
        </div>

        <div className="mt-6" data-three-readings-uncertainty-tree="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Uncertainty reduction</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
            How efficiently the class reduces uncertainty compared with the expected path, from active inference.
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
          Recognised taxonomies: SOLO, Bloom, Webb DOK, and Dreyfus.
        </p>
        <div className="mt-4">
          {classView.workDevelops.map((family) => (
            <FamilyBlock key={family.id} family={family} />
          ))}
        </div>
      </section>

      <section className={CARD} data-three-readings-ai="">
        <p className={LABEL}>Reading 3</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">AI use</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          How AI was used, when it entered the work, and how the learner treated AI output.
        </p>
        <div className="mt-4">
          {classView.aiUse.map((family) => (
            <FamilyBlock key={family.id} family={family} />
          ))}
        </div>
      </section>
    </div>
  );
}
