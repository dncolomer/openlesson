"use client";

import { useEffect, useState } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import { CanvasStatusCard } from "@/components/activity-editor/canvas-status-card";
import {
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
  LTI_TOGGLE_CARD,
} from "@/components/lti/lti-deep-link-chrome";
import { FLOW_COUNTDOWN_MINUTES } from "@/lib/flow-countdown";
import {
  emptyCanvasWorkState,
  type ActivityCanvasWorkState,
} from "@/lib/activity-editor/draft";

export function LtiActivityComparison({
  onContentsChange,
  referenceWork = emptyCanvasWorkState(),
  referenceHref = "#",
  referenceBlocked = false,
  onOpenReference,
  onRedoReference,
  onRemoveReference,
}: {
  onContentsChange?: (contents: {
    simulatedClass: boolean;
    aiUse: boolean;
    referenceSolution: boolean;
  }) => void;
  referenceWork?: ActivityCanvasWorkState;
  referenceHref?: string;
  referenceBlocked?: boolean;
  onOpenReference?: () => void;
  onRedoReference?: () => void;
  onRemoveReference?: () => void;
} = {}) {
  const terms = useTerms();
  const [recordReference, setRecordReference] = useState(referenceWork.status !== "idle");
  const [timeLimit, setTimeLimit] = useState(
    referenceWork.durationMinutes ? String(referenceWork.durationMinutes) : "",
  );

  useEffect(() => {
    onContentsChange?.({
      simulatedClass: false,
      aiUse: false,
      referenceSolution: recordReference || referenceWork.status === "saved",
    });
  }, [recordReference, referenceWork.status, onContentsChange]);

  useEffect(() => {
    if (referenceWork.status !== "idle") setRecordReference(true);
  }, [referenceWork.status]);

  return (
    <section className="mt-2 space-y-4" data-lti-comparison="">
      <div>
        <p className={LTI_LABEL}>Comparison data</p>
        <h2 className="mt-2 text-lg">{terms.giveStartingPoint}</h2>
        <p className={`${LTI_HINT} mt-2`}>{terms.comparisonHint}</p>
      </div>

      <input type="hidden" name="simulateClass" value="" />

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
              {terms.referenceHint}
            </span>
          </span>
        </button>
        <input type="hidden" name="createReference" value={recordReference ? "1" : ""} />
        {recordReference ? (
          <div className="space-y-3">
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
            {timeLimit ? <p className={LTI_HINT}>{timeLimit} min timer when you start</p> : null}
            <p className={LTI_HINT}>{terms.referenceAfterAdd}</p>
            <CanvasStatusCard
              kind="reference"
              work={referenceWork}
              href={referenceHref}
              blocked={referenceBlocked}
              onOpen={() => onOpenReference?.()}
              onRedo={() => onRedoReference?.()}
              onRemove={() => onRemoveReference?.()}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
