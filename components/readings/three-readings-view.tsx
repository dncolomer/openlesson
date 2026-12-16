"use client";

import { useMemo, useState } from "react";
import {
  distanceStatusCopy,
  formatStoredDistance,
  taxonomyStatusCopy,
  uncertaintyTreeStatusCopy,
  type TaxonomyFamilyView,
  type ThreeReadingsModel,
  type ThreeReadingsPerson,
} from "@/lib/readings/three-readings";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";
const CARD = "kr-card rounded-none p-5 sm:p-6";

function formatWhen(value: string | null): string {
  if (!value) return "Not yet";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return "Not yet";
  return new Date(ms).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

function FamilyBlock({ family }: { family: TaxonomyFamilyView }) {
  return (
    <div className="border-t border-[var(--kr-border)] py-3 first:border-t-0 first:pt-0" data-three-readings-family={family.id}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-[var(--kr-ink)]">{family.label}</p>
        <p className="text-sm text-[var(--kr-ink-secondary)]">{taxonomyStatusCopy(family)}</p>
      </div>
      {family.uncertain && family.nearest ? (
        <p className="mt-1 text-xs text-[var(--kr-ink-muted)]">Uncertain</p>
      ) : null}
    </div>
  );
}

function PersonReadings({ person }: { person: ThreeReadingsPerson }) {
  const { distance } = person;
  const tree = distance.uncertaintyTree;
  return (
    <div className="flex flex-col gap-6" data-three-readings-person={person.id}>
      <section className={CARD} data-three-readings-distance="">
        <p className={LABEL}>Reading 1</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">Reference</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          Closeness to the reference solution. Two metrics: distance to the reference embeddings, and Uncertainty reduction.
        </p>

        <div className="mt-6" data-three-readings-reference-embeddings="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Distance to the reference embeddings</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{distanceStatusCopy(distance)}</p>
          <p className="mt-4 font-mono text-3xl text-[var(--kr-ink)]" data-three-readings-distance-value="">
            {formatStoredDistance(distance.value)}
          </p>
          {distance.status === "uncertain" ? (
            <p className="mt-2 text-xs text-[var(--kr-ink-muted)]">Uncertain</p>
          ) : null}
          {distance.references.length === 0 && !distance.average ? (
            <p className="mt-2 text-sm text-[var(--kr-ink-secondary)]">Not yet</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {distance.references.map((row) => (
                <li
                  key={row.referenceId}
                  className="flex justify-between gap-3 text-[var(--kr-ink-secondary)]"
                  data-three-readings-reference={row.referenceId}
                  data-three-readings-reference-source={row.referenceSource}
                >
                  <span>
                    {row.sourceLabel} reference embedding
                  </span>
                  <span className="font-mono text-[var(--kr-ink)]">{formatStoredDistance(row.distance)}</span>
                </li>
              ))}
              {distance.average ? (
                <li className="flex justify-between gap-3 text-[var(--kr-ink-secondary)]" data-three-readings-reference-average="">
                  <span>Average of the reference embeddings</span>
                  <span className="font-mono text-[var(--kr-ink)]">
                    {formatStoredDistance(distance.average.distance)}
                  </span>
                </li>
              ) : null}
            </ul>
          )}
        </div>

        <div className="mt-6" data-three-readings-uncertainty-tree="">
          <h3 className="text-sm font-medium text-[var(--kr-ink)]">Uncertainty reduction</h3>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
            How efficiently the student reduces uncertainty compared with the expected path, from active inference.
          </p>
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{uncertaintyTreeStatusCopy(distance)}</p>
          {tree ? (
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[var(--kr-ink-muted)]">Distance</dt>
                <dd className="font-mono text-[var(--kr-ink)]">{formatStoredDistance(tree.distance)}</dd>
              </div>
              <div>
                <dt className="text-[var(--kr-ink-muted)]">Excess</dt>
                <dd className="font-mono text-[var(--kr-ink)]">{formatStoredDistance(tree.excess)}</dd>
              </div>
              <div>
                <dt className="text-[var(--kr-ink-muted)]">Steps</dt>
                <dd className="font-mono text-[var(--kr-ink)]">
                  {tree.steps == null ? "Not yet" : String(tree.steps)}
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
          From the skills embeddings model. Recognised taxonomies: SOLO, Bloom, Webb DOK, and Dreyfus.
        </p>
        <div className="mt-4">
          {person.workDevelops.map((family) => (
            <FamilyBlock key={family.id} family={family} />
          ))}
        </div>
      </section>

      <section className={CARD} data-three-readings-ai="">
        <p className={LABEL}>Reading 3</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">AI use</h2>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">
          From the AI-use embeddings model. How AI was used, when it entered the work, and how the learner treated AI output.
        </p>
        <div className="mt-4">
          {person.aiUse.map((family) => (
            <FamilyBlock key={family.id} family={family} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function ThreeReadingsView({
  model,
  onSelectPerson,
}: {
  model: ThreeReadingsModel;
  onSelectPerson?: (id: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(model.selectedId);
  const selected = useMemo(() => {
    const wanted = String(selectedId || model.selectedId || "").trim();
    return (
      model.people.find((row) => row.id === wanted || row.displayName === wanted) ??
      model.people[0] ??
      null
    );
  }, [model.people, model.selectedId, selectedId]);

  function select(id: string) {
    setSelectedId(id);
    onSelectPerson?.(id);
  }

  return (
    <div className="flex min-h-0 flex-col gap-6 lg:flex-row" data-three-readings="">
      <aside className={`${CARD} lg:w-[min(22rem,34%)] lg:shrink-0`} data-three-readings-people="">
        <p className={LABEL}>People</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">{model.title}</h2>
        {model.subtitle ? (
          <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{model.subtitle}</p>
        ) : null}
        {model.simulated ? (
          <p className="mt-2 text-xs text-[var(--kr-ink-muted)]" data-three-readings-simulated="">
            Simulated people are labelled and never mixed into live results.
          </p>
        ) : null}
        {model.people.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--kr-ink-secondary)]" data-three-readings-empty="">
            Not yet
          </p>
        ) : (
          <ul className="mt-4 space-y-1">
            {model.people.map((row) => {
              const active = selected?.id === row.id;
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    className={`flex w-full items-start justify-between gap-3 rounded-none px-2 py-2 text-left text-sm ${
                      active
                        ? "bg-[var(--kr-accent-soft)] text-[var(--kr-ink)]"
                        : "text-[var(--kr-ink-secondary)] hover:bg-[var(--kr-control-hover)] hover:text-[var(--kr-ink)]"
                    }`}
                    aria-pressed={active}
                    data-three-readings-open-person={row.id}
                    onClick={() => select(row.id)}
                  >
                    <span>
                      {row.displayName}
                      {row.origin === "simulated" ? (
                        <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--kr-ink-muted)]">
                          Simulated
                        </span>
                      ) : null}
                    </span>
                    <span className="font-mono text-xs">{formatStoredDistance(row.distance.value)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {selected ? (
          <p className="mt-4 text-xs text-[var(--kr-ink-muted)]">
            Last activity {formatWhen(selected.lastActivityAt)}
          </p>
        ) : null}
      </aside>
      <div className="min-w-0 flex-1">
        {selected ? (
          <PersonReadings person={selected} />
        ) : (
          <p className="text-sm text-[var(--kr-ink-secondary)]">Not yet</p>
        )}
      </div>
    </div>
  );
}
