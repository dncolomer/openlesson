"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { LtiActivityComparison } from "@/components/lti/lti-activity-comparison";
import { LtiActivityReuseList } from "@/components/lti/lti-activity-reuse-list";
import { LtiClassMapPanel } from "@/components/lti/lti-class-map-panel";
import { LtiCommandsAuthoring } from "@/components/lti/lti-commands-authoring";
import {
  LTI_BADGE,
  LTI_BTN,
  LTI_CARD,
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";
import type { LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import {
  LTI_DEEP_LINK_HANDOFF_MESSAGE,
  deepLinkHandoffChannelName,
} from "@/lib/lti/handoff-protocol";

type CatalogProtocol = {
  type: "protocol";
  id: string;
  name: string;
  challenge?: string;
  publicToken: string;
};

function formBody(form: HTMLFormElement): Record<string, string> {
  const data = new FormData(form);
  const out: Record<string, string> = {};
  for (const [key, value] of data.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

function notifyHandoffComplete(handoffId: string, item: LtiDeepLinkCatalogItem) {
  const message = {
    type: LTI_DEEP_LINK_HANDOFF_MESSAGE,
    handoffId,
    status: "complete" as const,
    item,
  };
  try {
    const channel = new BroadcastChannel(deepLinkHandoffChannelName(handoffId));
    channel.postMessage(message);
    channel.close();
  } catch {
    // BroadcastChannel is optional; poll covers this.
  }
  if (window.opener && window.opener !== window) {
    try {
      window.opener.postMessage(message, window.location.origin);
    } catch {
      // opener may already be gone
    }
  }
}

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
  initialReuseOpen = false,
  initialCommandsJson = "",
}: {
  handoffToken?: string;
  handoffId?: string;
  initialReuseOpen?: boolean;
  initialCommandsJson?: string;
} = {}) {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [protocols, setProtocols] = useState<CatalogProtocol[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [reuseOpen, setReuseOpen] = useState(initialReuseOpen);
  const [classMapContents, setClassMapContents] = useState({
    simulatedClass: false,
    aiUse: false,
    referenceSolution: false,
  });
  const createFormRef = useRef<HTMLFormElement | null>(null);
  const editor = Boolean(handoffToken);
  const onClassMapContents = useCallback(
    (contents: typeof classMapContents) => setClassMapContents(contents),
    [],
  );

  useEffect(() => {
    const headers: HeadersInit = {};
    if (handoffToken) headers.Authorization = `Bearer ${handoffToken}`;
    void fetch("/api/lti/catalog", { headers, credentials: handoffToken ? "omit" : "same-origin" })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload?.error?.message || "Could not load catalog");
        }
        setProtocols(Array.isArray(payload.protocols) ? payload.protocols : []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load catalog"))
      .finally(() => setCatalogLoading(false));
  }, [handoffToken]);

  async function submitViaHandoff(event: FormEvent<HTMLFormElement>) {
    if (!handoffToken) return;
    event.preventDefault();
    const body = formBody(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/lti/deep-link/handoff/complete", {
        method: "POST",
        credentials: "omit",
        headers: {
          Authorization: `Bearer ${handoffToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error?.message || "Could not add this to the course");
      }
      const item = payload.item as LtiDeepLinkCatalogItem | undefined;
      if (handoffId && item) notifyHandoffComplete(handoffId, item);
      setDone(true);
      window.setTimeout(() => {
        try {
          window.close();
        } catch {
          // stay on the done screen
        }
      }, 400);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add this to the course");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <LtiDeepLinkDone />;

  return (
    <main
      className="min-h-full bg-[var(--lti-bg)] px-4 py-5 sm:px-6 sm:py-8"
      data-lti-deep-link=""
      data-lti-deep-link-editor={editor ? "" : undefined}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <div className="max-w-3xl">
          <p className={LTI_LABEL}>Uncertain Systems</p>
          <h1 className="mt-2 font-serif text-2xl">Create an activity</h1>
          <p className="mt-1 text-sm text-[var(--lti-muted)]">
            Pick a public catalog task (coming soon), reuse one of your existing activities, or
            create a new one below. Students open it from this course item.
          </p>
        </div>
        {error ? <p className="text-sm text-[var(--lti-danger)]">{error}</p> : null}

        <div className="flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)] xl:items-start">
          <form
            ref={createFormRef}
            method="post"
            action="/api/lti/deep-link"
            className={`${LTI_CARD} flex min-w-0 flex-col`}
            data-lti-deep-link-create-problem=""
            onSubmit={editor ? submitViaHandoff : undefined}
          >
            <input type="hidden" name="type" value="create_protocol" />
            <p className={LTI_LABEL}>Start from an existing activity</p>
            <div
              className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2"
              data-lti-start-options=""
            >
              <div
                className="flex min-h-24 flex-col justify-between gap-2 border border-[var(--lti-border)] bg-[var(--lti-input-bg)] px-3 py-3 opacity-60"
                data-lti-public-catalog=""
              >
                <p className="text-sm leading-5">Pick an existing task from a public catalog</p>
                <span className={`${LTI_BADGE} w-fit`}>Coming soon</span>
              </div>
              <button
                type="button"
                className={`flex min-h-24 flex-col justify-center gap-1 border px-3 py-3 text-left ${
                  reuseOpen
                    ? "border-[var(--lti-fg)] bg-[var(--lti-input-bg)]"
                    : "border-[var(--lti-border)] bg-[var(--lti-input-bg)]"
                }`}
                aria-pressed={reuseOpen}
                aria-expanded={reuseOpen}
                data-lti-reuse-toggle=""
                onClick={() => setReuseOpen((open) => !open)}
              >
                <span className="text-sm leading-5">Reuse one of your existing activities</span>
                <span className="text-xs leading-5 text-[var(--lti-muted)]">
                  Opens a compact list. Use Select on a row to add it to the course.
                </span>
              </button>
            </div>
            {reuseOpen ? (
              <div className="mt-4" data-lti-reuse-panel="">
                <LtiActivityReuseList
                  activities={protocols}
                  loading={catalogLoading}
                  selectedId={selectedActivityId}
                  onSelect={setSelectedActivityId}
                  busy={busy}
                  editor={editor}
                  embedded
                  onSubmit={editor ? submitViaHandoff : undefined}
                />
              </div>
            ) : null}
            <p className={`${LTI_LABEL} mt-6`}>Create a new activity</p>
            <h2 className="mt-2 text-lg">The task</h2>
            <p className={LTI_HINT}>Text only; voice, camera and file uploads stay off.</p>
            <label className="mt-4 block">
              <span className={LTI_LABEL}>Activity title</span>
              <input
                className={LTI_FIELD}
                name="name"
                required
                maxLength={200}
                placeholder="Medical test Bayes"
              />
            </label>
            <label className="mt-4 block">
              <span className={LTI_LABEL}>What students solve</span>
              <textarea
                className={`${LTI_FIELD} min-h-32 resize-y`}
                name="problem"
                required
                maxLength={8000}
                placeholder="A test is 99% accurate. Prevalence is 0.5%. What is P(disease | positive)?"
              />
            </label>
            <label className="mt-4 block">
              <span className={LTI_LABEL}>Instructions for students</span>
              <textarea
                className={`${LTI_FIELD} min-h-20 resize-y`}
                name="note"
                maxLength={500}
                placeholder="Work on the canvas. Write the steps you take."
              />
            </label>
            <div className="mt-6">
              <LtiCommandsAuthoring
                getTitle={() => {
                  const field = createFormRef.current?.elements.namedItem("name");
                  return field && "value" in field ? String(field.value) : "";
                }}
                getProblem={() => {
                  const field = createFormRef.current?.elements.namedItem("problem");
                  return field && "value" in field ? String(field.value) : "";
                }}
                initialJson={initialCommandsJson}
              />
            </div>
            <div className="mt-6 pb-24">
              <LtiActivityComparison onContentsChange={onClassMapContents} />
            </div>
            <div
              className="sticky bottom-0 z-10 -mb-2 border-t border-[var(--lti-border)] bg-[var(--lti-panel)] py-3"
              data-lti-deep-link-publish=""
            >
              <button type="submit" className={`${LTI_BTN} w-full sm:w-auto`} disabled={busy}>
                {busy ? "Adding…" : "Add to course"}
              </button>
            </div>
          </form>

          <div className="flex min-w-0 flex-col gap-5">
            <LtiClassMapPanel
              contents={{ ...classMapContents, realStudents: false }}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
