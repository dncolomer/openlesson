"use client";

import { useEffect, useMemo, useState } from "react";
import { UnsysCanvas } from "unsys-canvas";
import "unsys-canvas/styles.css";
import {
  LTI_BTN,
  LTI_BTN_SECONDARY,
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
  LTI_TOGGLE_CARD,
} from "@/components/lti/lti-deep-link-chrome";
import {
  CLASS_APPROACHES,
  DEFAULT_SIMULATED_CLASS_SIZE,
  MAX_SIMULATED_CLASS_SIZE,
  MIN_SIMULATED_CLASS_SIZE,
  type ClassApproachId,
} from "@/lib/lti/activity-comparison";
import { FLOW_COUNTDOWN_MINUTES } from "@/lib/flow-countdown";

const EMPTY_SCENE = { elements: [], appState: {}, files: {} };

function toggleApproach(
  current: readonly ClassApproachId[],
  id: ClassApproachId,
): ClassApproachId[] {
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
}

export function LtiActivityComparison({
  onContentsChange,
}: {
  onContentsChange?: (contents: {
    simulatedClass: boolean;
    aiUse: boolean;
    referenceSolution: boolean;
  }) => void;
} = {}) {
  const [simulate, setSimulate] = useState(false);
  const [classSize, setClassSize] = useState(String(DEFAULT_SIMULATED_CLASS_SIZE));
  const [approaches, setApproaches] = useState<ClassApproachId[]>(
    CLASS_APPROACHES.map((row) => row.id),
  );
  const [includeAiUse, setIncludeAiUse] = useState(false);
  const [recordReference, setRecordReference] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [timeLimit, setTimeLimit] = useState("");
  const remainingLabel = useMemo(() => {
    if (!timeLimit) return "";
    return `${timeLimit} min timer when you start`;
  }, [timeLimit]);

  useEffect(() => {
    onContentsChange?.({
      simulatedClass: simulate,
      aiUse: simulate && includeAiUse,
      referenceSolution: recordReference,
    });
  }, [simulate, includeAiUse, recordReference, onContentsChange]);

  return (
    <section className="mt-2 space-y-4" data-lti-comparison="">
      <div>
        <p className={LTI_LABEL}>Comparison data</p>
        <h2 className="mt-2 text-lg">Give your class a starting point</h2>
        <p className={`${LTI_HINT} mt-2`}>
          Add a simulated class first so you have labelled paths to compare with. Recording a
          reference solution is optional after that. Both write to this activity&apos;s one class
          map.
        </p>
      </div>

      <div className="space-y-3" data-lti-simulated-class="">
        <button
          type="button"
          className={LTI_TOGGLE_CARD}
          aria-pressed={simulate}
          data-lti-simulate-class=""
          onClick={() => setSimulate((value) => !value)}
        >
          <span
            className={`mt-0.5 inline-flex h-4 w-4 shrink-0 border border-[var(--lti-border)] ${
              simulate ? "bg-[var(--lti-btn-bg)]" : ""
            }`}
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block text-sm">Add a simulated class</span>
            <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
              This helps you when assessing the group or individual students: you can compare them
              with simulated students. Simulated students are always labelled and never mixed into
              real results.
            </span>
          </span>
        </button>
        <input type="hidden" name="simulateClass" value={simulate ? "1" : ""} />
        {simulate ? (
          <div className="space-y-3 border border-[var(--lti-border)] p-3">
            <label className="block">
              <span className={LTI_LABEL}>Class size</span>
              <input
                className={LTI_FIELD}
                name="classSize"
                type="number"
                min={MIN_SIMULATED_CLASS_SIZE}
                max={MAX_SIMULATED_CLASS_SIZE}
                value={classSize}
                onChange={(event) => setClassSize(event.target.value)}
              />
            </label>
            <p className={LTI_LABEL}>Mix of approaches</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {CLASS_APPROACHES.map((approach) => {
                const on = approaches.includes(approach.id);
                return (
                  <button
                    key={approach.id}
                    type="button"
                    className={LTI_TOGGLE_CARD}
                    aria-pressed={on}
                    data-lti-class-approach={approach.id}
                    onClick={() => setApproaches(toggleApproach(approaches, approach.id))}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 border border-[var(--lti-border)] ${
                        on ? "bg-[var(--lti-btn-bg)]" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm">{approach.name}</span>
                      <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
                        {approach.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <input type="hidden" name="approaches" value={approaches.join(",")} />
            <button
              type="button"
              className={LTI_TOGGLE_CARD}
              aria-pressed={includeAiUse}
              data-lti-include-ai-use=""
              onClick={() => setIncludeAiUse((value) => !value)}
            >
              <span
                className={`mt-0.5 inline-flex h-4 w-4 shrink-0 border border-[var(--lti-border)] ${
                  includeAiUse ? "bg-[var(--lti-btn-bg)]" : ""
                }`}
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block text-sm">Include AI use patterns</span>
                <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
                  Adds labelled runs that used an assistant, so you can see those paths as their own
                  group.
                </span>
              </span>
            </button>
            <input type="hidden" name="includeAiUse" value={includeAiUse ? "1" : ""} />
          </div>
        ) : null}
      </div>

      <div className="space-y-3" data-lti-reference-solution="">
        <button
          type="button"
          className={LTI_TOGGLE_CARD}
          aria-pressed={recordReference}
          onClick={() => setRecordReference((value) => !value)}
        >
          <span
            className={`mt-0.5 inline-flex h-4 w-4 shrink-0 border border-[var(--lti-border)] ${
              recordReference ? "bg-[var(--lti-btn-bg)]" : ""
            }`}
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block text-sm">Record your reference solution</span>
            <span className="mt-1 block text-xs leading-5 text-[var(--lti-muted)]">
              Your path becomes the reference line in Class drift and learner paths.
            </span>
          </span>
        </button>
        <input type="hidden" name="createReference" value={recordReference ? "1" : ""} />
        {recordReference ? (
          <div className="space-y-3 border border-[var(--lti-border)] p-3">
            <label className="block">
              <span className={LTI_LABEL}>Time limit (optional)</span>
              <select
                className={LTI_FIELD}
                name="durationMinutes"
                value={timeLimit}
                onChange={(event) => setTimeLimit(event.target.value)}
              >
                <option value="">No timer</option>
                {FLOW_COUNTDOWN_MINUTES.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} minutes
                  </option>
                ))}
              </select>
            </label>
            {remainingLabel ? <p className={LTI_HINT}>{remainingLabel}</p> : null}
            <p className={LTI_HINT}>
              Draw your solution on the canvas. The time limit is saved on this activity. Completing
              a run after you add it to the course stores the line used in Class drift.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={LTI_BTN}
                onClick={() => {
                  setRecording(true);
                  setRecorded(false);
                }}
              >
                {recording ? "Recording…" : "Start on the canvas"}
              </button>
              {recording ? (
                <button
                  type="button"
                  className={LTI_BTN_SECONDARY}
                  onClick={() => {
                    setRecording(false);
                    setRecorded(true);
                  }}
                >
                  Save this drawing
                </button>
              ) : null}
            </div>
            {recorded ? (
              <p className="text-sm text-[var(--lti-muted)]">
                Drawing saved in this editor. The activity time limit is included when you add it to
                the course.
              </p>
            ) : null}
            {recording ? (
              <div
                className="h-[22rem] border border-[var(--lti-subtle)]/40"
                data-lti-reference-canvas=""
              >
                <UnsysCanvas
                  boardId="reference-solution"
                  initialScene={EMPTY_SCENE}
                  onSceneChange={() => {}}
                  onAsk={async () => ({ text: "" })}
                  actor={{ id: "author", label: "Author" }}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
