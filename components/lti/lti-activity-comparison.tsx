"use client";

import { useEffect, useState } from "react";
import { useTerms } from "@/components/audience/audience-provider";
import { CanvasStatusCard } from "@/components/activity-editor/canvas-status-card";
import {
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";
import { FLOW_COUNTDOWN_MINUTES } from "@/lib/flow-countdown";
import {
  canvasWorkIsReady,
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
  const [timeLimit, setTimeLimit] = useState(
    referenceWork.durationMinutes ? String(referenceWork.durationMinutes) : "",
  );
  const referenceReady = canvasWorkIsReady(referenceWork) || referenceWork.status === "open";

  useEffect(() => {
    onContentsChange?.({
      simulatedClass: false,
      aiUse: false,
      referenceSolution: referenceReady,
    });
  }, [referenceReady, onContentsChange]);

  useEffect(() => {
    if (referenceWork.durationMinutes) setTimeLimit(String(referenceWork.durationMinutes));
  }, [referenceWork.durationMinutes]);

  return (
    <section className="space-y-4" data-lti-comparison="" data-lti-reference-solution="">
      <div>
        <p className={LTI_LABEL}>Reference</p>
        <h2 className="mt-2 text-lg">{terms.giveStartingPoint}</h2>
        <p className={`${LTI_HINT} mt-2`}>{terms.comparisonHint}</p>
      </div>

      <input type="hidden" name="simulateClass" value="" />
      <input type="hidden" name="createReference" value={referenceReady ? "1" : ""} />

      <label className="block">
        <span className={LTI_LABEL}>{terms.referenceTimeLimit}</span>
        <select
          className={LTI_FIELD}
          name="referenceDurationMinutes"
          value={timeLimit}
          onChange={(event) => setTimeLimit(event.target.value)}
          data-activity-reference-time=""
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
      <p className="text-sm">Record your reference solve</p>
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
    </section>
  );
}
