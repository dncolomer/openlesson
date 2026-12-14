"use client";

import { LTI_CARD, LTI_HINT, LTI_LABEL } from "@/components/lti/lti-deep-link-chrome";
import {
  CLASS_MAP_EMPTY_COPY,
  classMapHasData,
  type LtiClassMapContents,
} from "@/lib/lti/activity-class-map";

function holdLine(label: string, on: boolean, pending: string, off: string) {
  return (
    <li className="text-sm text-[var(--lti-muted)]">
      <span className="text-[var(--lti-fg)]">{label}:</span> {on ? pending : off}
    </li>
  );
}

export function LtiClassMapPanel({ contents }: { contents: LtiClassMapContents }) {
  const filled = classMapHasData(contents);
  return (
    <section className={LTI_CARD} data-lti-deep-link-regions="" data-lti-class-map="">
      <p className={LTI_LABEL}>Class map</p>
      <p className="mt-2 text-sm text-[var(--lti-muted)]">
        This activity has one class map. It is created when you add the activity to the course.
        Simulated class, AI use, and your reference solution all land on that same map.
      </p>
      {filled ? (
        <ul className="mt-4 space-y-1" data-lti-class-map-summary="">
          {holdLine("Simulated class", contents.simulatedClass, "will be added", "not added yet")}
          {holdLine("AI use", contents.aiUse, "will be added", "not added yet")}
          {holdLine(
            "Reference solution",
            contents.referenceSolution,
            "will be added",
            "not added yet",
          )}
          {holdLine("Real students", contents.realStudents, "present", "none yet")}
        </ul>
      ) : (
        <p className={`mt-4 ${LTI_HINT}`} data-lti-class-map-empty="">
          {CLASS_MAP_EMPTY_COPY}
        </p>
      )}
    </section>
  );
}
