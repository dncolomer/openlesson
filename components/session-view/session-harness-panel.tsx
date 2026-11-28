"use client";

import { useState } from "react";
import {
  SessionHiddenStatesButton,
  SessionHiddenStatesModal,
} from "@/components/session-view/session-hidden-states-modal";
import {
  useSessionFieldReveal,
  useSessionPolicyInferences,
  useSessionPolicySuggestion,
} from "@/components/session-view/session-policy-context";
import { SessionStageProgress } from "@/components/session-view/session-stage-progress";
import { sessionHarnessFocusLine } from "@/lib/session-harness";
import type { SessionGuideId } from "@/lib/session-instructions";
import { sessionStageProgressLine } from "@/lib/session-stage-progress";

export function SessionHarnessPanel({
  guide,
  remainingSeconds = 0,
}: {
  guide: SessionGuideId;
  remainingSeconds?: number;
}) {
  const reveal = useSessionFieldReveal();
  const suggestion = useSessionPolicySuggestion();
  const inferences = useSessionPolicyInferences();
  void reveal;
  const stageLine = sessionStageProgressLine({ kind: "verify", remainingSeconds });
  const nextLine = sessionHarnessFocusLine({
    guide,
    suggestion,
    inferenceLabel: inferences.at(-1)?.label ?? null,
  });
  const [hiddenStatesOpen, setHiddenStatesOpen] = useState(false);
  const showHiddenStates = false;
  return (
    <div data-session-harness={guide} className="flex h-full min-h-0 flex-col overflow-hidden bg-black text-white">
      <div className="relative shrink-0 px-3 pt-2">
        <SessionStageProgress kind="verify" label={stageLine.label} placement="panel" />
      </div>
      <p
        data-session-harness-next=""
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3 font-mono text-[13px] leading-relaxed text-white/90"
      >
        {nextLine}
      </p>
      {showHiddenStates ? (
        <div className="shrink-0 border-t border-white/20 px-3 py-2">
          <SessionHiddenStatesButton onClick={() => setHiddenStatesOpen(true)} />
          <SessionHiddenStatesModal
            open={hiddenStatesOpen}
            onClose={() => setHiddenStatesOpen(false)}
          />
        </div>
      ) : null}
    </div>
  );
}
