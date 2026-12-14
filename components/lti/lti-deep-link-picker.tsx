"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { LtiActivityComparison } from "@/components/lti/lti-activity-comparison";
import { LtiCommandsAuthoring } from "@/components/lti/lti-commands-authoring";
import {
  LTI_BADGE,
  LTI_BTN,
  LTI_BTN_DISABLED,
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

type CatalogRegion = {
  type: "region";
  id: string;
  name: string;
  kind: string;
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
}: {
  handoffToken?: string;
  handoffId?: string;
} = {}) {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [protocols, setProtocols] = useState<CatalogProtocol[]>([]);
  const [regions, setRegions] = useState<CatalogRegion[]>([]);
  const createFormRef = useRef<HTMLFormElement | null>(null);
  const editor = Boolean(handoffToken);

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
        setRegions(Array.isArray(payload.regions) ? payload.regions : []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load catalog"));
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
            Create a new activity, or reuse one of your activities. Students open it from this
            course item.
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
            <p className={LTI_LABEL}>Create a new activity</p>
            <h2 className="mt-2 text-lg">The task</h2>
            <p className={LTI_HINT}>Text only; voice, camera and file uploads stay off.</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={LTI_BTN_DISABLED}
                disabled
                data-lti-public-catalog=""
              >
                Pick an existing task from a public catalog
              </button>
              <span className={LTI_BADGE}>Coming soon</span>
            </div>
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
              />
            </div>
            <div className="mt-6 pb-24">
              <LtiActivityComparison />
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
            <section className={LTI_CARD} data-lti-deep-link-protocols="">
              <p className={LTI_LABEL}>Reuse one of your activities</p>
              <ul className="mt-4 space-y-2">
                {protocols.length === 0 ? (
                  <li className="text-sm text-[var(--lti-subtle)]">
                    No activities in this organization yet.
                  </li>
                ) : (
                  protocols.map((protocol) => (
                    <li key={protocol.id}>
                      <form
                        method="post"
                        action="/api/lti/deep-link"
                        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                        onSubmit={editor ? submitViaHandoff : undefined}
                      >
                        <input type="hidden" name="type" value="protocol" />
                        <input type="hidden" name="id" value={protocol.id} />
                        <input type="hidden" name="name" value={protocol.name} />
                        <input type="hidden" name="publicToken" value={protocol.publicToken} />
                        <div className="min-w-0">
                          <p className="text-sm">{protocol.name}</p>
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
                            {protocol.challenge || "Activity"}
                          </p>
                        </div>
                        <button type="submit" className={LTI_BTN} disabled={busy}>
                          Add
                        </button>
                      </form>
                    </li>
                  ))
                )}
              </ul>
            </section>

            <section className={LTI_CARD} data-lti-deep-link-regions="" data-lti-class-map="">
              <p className={LTI_LABEL}>Class map</p>
              <p className="mt-2 text-sm text-[var(--lti-muted)]">
                Where your students&apos; approaches group together, built from the simulated class
                and your reference solution.
              </p>
              <ul className="mt-4 space-y-2">
                {regions.length === 0 ? (
                  <li className="text-sm text-[var(--lti-subtle)]">
                    You&apos;ll see data here as students start working through the activity. You can
                    also add a simulated class and your reference solution to see them here alongside
                    your students.
                  </li>
                ) : (
                  regions.map((region) => (
                    <li key={region.id}>
                      <form
                        method="post"
                        action="/api/lti/deep-link"
                        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                        onSubmit={editor ? submitViaHandoff : undefined}
                      >
                        <input type="hidden" name="type" value="region" />
                        <input type="hidden" name="id" value={region.id} />
                        <input type="hidden" name="name" value={region.name} />
                        <input type="hidden" name="kind" value={region.kind} />
                        <div className="min-w-0">
                          <p className="text-sm">{region.name}</p>
                        </div>
                        <button type="submit" className={LTI_BTN} disabled={busy}>
                          Add
                        </button>
                      </form>
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
