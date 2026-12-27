"use client";

import {
  DistanceMeter,
  FamilyTypeTrack,
  RunDistanceSparkline,
  SkillsModelUnlock,
} from "@/components/readings/readings-charts";
import {
  distanceStatusCopy,
  formatProximity,
  formatStoredDistance,
  mentalModelBandLabel,
  presentTaxonomyFamily,
  uncertaintyTreeStatusCopy,
  visibleAiUseFamilies,
  type ThreeReadingsPerson,
} from "@/lib/readings/three-readings";
import type { LtiActivityPersonRun } from "@/lib/lti/activity-results";
import type { SkillsModelReading } from "@/lib/readings/v4-axes";

const LABEL = "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--kr-ink-muted)]";
const CARD = "kr-card rounded-none p-5 sm:p-6";

function formatWhen(value: string | null): string {
  if (!value) return "Not yet";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return "Not yet";
  return new Date(ms).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

function PersonReadings({ person }: { person: ThreeReadingsPerson }) {
  const maturity = person.mentalModelMaturity;
  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-3">
      <section data-person-run-reference="">
        <p className={LABEL}>Reading 1</p>
        <h3 className="mt-2 text-base text-[var(--kr-ink)]">Reference Proximity</h3>
        <p className="mt-1 text-sm text-[var(--kr-ink-secondary)]">{distanceStatusCopy(person.distance)}</p>
        <DistanceMeter value={person.distance.value} />
        <p className="mt-2 font-mono text-sm text-[var(--kr-ink-muted)]" data-reference-proximity="">
          Cosine proximity {formatProximity(person.referenceProximity.cosine_similarity)}
        </p>
        <p className="mt-3 text-sm text-[var(--kr-ink-secondary)]">
          {uncertaintyTreeStatusCopy(person.distance)}
        </p>
        {person.distance.uncertaintyTree ? (
          <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-[var(--kr-ink-muted)]">Distance</dt>
              <dd className="font-mono">{formatStoredDistance(person.distance.uncertaintyTree.distance)}</dd>
            </div>
            <div>
              <dt className="text-[var(--kr-ink-muted)]">Excess</dt>
              <dd className="font-mono">{formatStoredDistance(person.distance.uncertaintyTree.excess)}</dd>
            </div>
            <div>
              <dt className="text-[var(--kr-ink-muted)]">Steps</dt>
              <dd className="font-mono">
                {person.distance.uncertaintyTree.steps == null
                  ? "Not yet"
                  : String(person.distance.uncertaintyTree.steps)}
              </dd>
            </div>
          </dl>
        ) : null}
      </section>
      <section data-person-run-maturity="">
        <p className={LABEL}>Reading 2</p>
        <h3 className="mt-2 text-base text-[var(--kr-ink)]">Mental Model Maturity</h3>
        <p className="mt-2 text-lg text-[var(--kr-ink)]" data-mental-model-band="">
          {mentalModelBandLabel(maturity?.value_band ?? null)}
        </p>
        <p className="mt-1 font-mono text-sm text-[var(--kr-ink-muted)]">
          {maturity?.value == null ? "Not yet" : maturity.value.toFixed(3)}
          {maturity?.definition ? ` · ${maturity.definition}` : ""}
        </p>
      </section>
      <section data-person-run-ai="">
        <p className={LABEL}>Reading 3</p>
        <h3 className="mt-2 text-base text-[var(--kr-ink)]">AI use</h3>
        <div className="mt-1">
          {visibleAiUseFamilies(person.aiUse).map((family) => (
            <FamilyTypeTrack key={family.id} family={family} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function PersonRunsView({
  displayName,
  runs,
  skillsModel,
}: {
  displayName: string;
  runs: readonly LtiActivityPersonRun[];
  skillsModel?: SkillsModelReading | null;
}) {
  if (!runs.length) {
    return (
      <section className={CARD} data-person-runs-empty="">
        <p className="text-sm text-[var(--kr-ink-secondary)]">No stored runs yet for {displayName}.</p>
      </section>
    );
  }
  return (
    <div className="flex flex-col gap-6" data-person-runs="">
      <section className={CARD} data-person-runs-overview="">
        <p className={LABEL}>Runs</p>
        <h2 className="mt-2 text-lg text-[var(--kr-ink)]">
          {runs.length === 1 ? "1 stored run" : `${runs.length} stored runs`} for {displayName}
        </h2>
        <RunDistanceSparkline values={runs.map((run) => run.person.distance.value)} />
        <section className="mt-6" data-person-skills-model="">
          <p className={LABEL}>Reading 4</p>
          <h3 className="mt-2 text-base text-[var(--kr-ink)]">Skills Model</h3>
          <SkillsModelUnlock reading={skillsModel ?? runs[0]?.person.skillsModel} />
          {(skillsModel ?? runs[0]?.person.skillsModel)?.status === "ready"
            ? (skillsModel ?? runs[0]!.person.skillsModel).taxonomies?.map((family) => (
                <FamilyTypeTrack key={family.id} family={presentTaxonomyFamily(family)} />
              ))
            : null}
        </section>
      </section>
      {runs.map((run) => (
        <article
          key={run.embeddingId}
          className={CARD}
          data-person-run=""
          data-person-run-id={run.runId || run.embeddingId}
        >
          <p className={LABEL}>{run.origin === "simulated" ? "Simulated run" : "Run"}</p>
          <h2 className="mt-2 text-lg text-[var(--kr-ink)]">{formatWhen(run.createdAt)}</h2>
          <PersonReadings person={run.person} />
        </article>
      ))}
    </div>
  );
}
