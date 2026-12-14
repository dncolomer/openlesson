"use client";

import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { LTI_LABEL } from "@/components/lti/lti-deep-link-chrome";
import type { ActivityEditorDraftPayload } from "@/lib/activity-editor/draft";

export function LtiDeepLinkForbidden() {
  return (
    <main className="min-h-full bg-[var(--lti-bg)] px-4 py-6 sm:px-6 sm:py-10" data-lti-deep-link-forbidden="">
      <div className="mx-auto w-full max-w-2xl">
        <p className={LTI_LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">Course staff only</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">
          Adding an activity is available to instructors and administrators.
        </p>
      </div>
    </main>
  );
}

export function LtiDeepLinkDone() {
  return (
    <main className="min-h-full bg-[var(--lti-bg)] px-4 py-6 sm:px-6 sm:py-10" data-lti-deep-link-done="">
      <div className="mx-auto w-full max-w-2xl">
        <p className={LTI_LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">Done, you can close this tab</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">
          The course window will finish adding the activity.
        </p>
      </div>
    </main>
  );
}

export function LtiDeepLinkPicker({
  handoffToken,
  handoffId,
  draftToken,
  initialDraft,
  initialReuseOpen = false,
  initialCommandsJson = "",
}: {
  handoffToken?: string;
  handoffId?: string;
  draftToken?: string;
  initialDraft?: ActivityEditorDraftPayload;
  initialReuseOpen?: boolean;
  initialCommandsJson?: string;
} = {}) {
  return (
    <ActivityEditor
      handoffToken={handoffToken}
      handoffId={handoffId}
      draftToken={draftToken}
      initialDraft={initialDraft}
      initialReuseOpen={initialReuseOpen}
      initialCommandsJson={initialCommandsJson}
    />
  );
}
