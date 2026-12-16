"use client";

import { useTerms } from "@/components/audience/audience-provider";
import { LTI_CARD, LTI_HINT, LTI_LABEL } from "@/components/lti/lti-deep-link-chrome";
import { classMapHasData, type LtiClassMapContents } from "@/lib/lti/activity-class-map";

function holdLine(label: string, on: boolean, pending: string, off: string) {
  return (
    <li className="text-sm text-[var(--lti-muted)]">
      <span className="text-[var(--lti-fg)]">{label}:</span> {on ? pending : off}
    </li>
  );
}

export function LtiClassMapPanel({ contents }: { contents: LtiClassMapContents }) {
  const terms = useTerms();
  const filled = classMapHasData(contents);
  return (
    <section className={LTI_CARD} data-lti-deep-link-regions="" data-lti-class-map="">
      <p className={LTI_LABEL}>{terms.classMapTitle}</p>
      <p className="mt-2 text-sm text-[var(--lti-muted)]">{terms.classMapBody}</p>
      {filled ? (
        <ul className="mt-4 space-y-1" data-lti-class-map-summary="">
          {contents.simulatedClass
            ? holdLine(terms.simulatedGroup, true, "present", "not added yet")
            : null}
          {contents.aiUse ? holdLine("AI use", true, "present", "not added yet") : null}
          {holdLine(
            "Reference solution",
            contents.referenceSolution,
            "will be added",
            "not added yet",
          )}
          {holdLine(terms.realUsers, contents.realStudents, "present", "none yet")}
        </ul>
      ) : (
        <p className={`mt-4 ${LTI_HINT}`} data-lti-class-map-empty="">
          {terms.classMapEmpty}
        </p>
      )}
    </section>
  );
}
