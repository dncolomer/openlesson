"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LTI_BTN,
  LTI_BTN_SECONDARY,
  LTI_CARD,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";
import type { LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import {
  catalogItemFields,
  deepLinkHandoffChannelName,
  parseDeepLinkHandoffMessage,
} from "@/lib/lti/handoff-protocol";
import { PUBLIC_CANVAS_DEMO_HREF, PUBLIC_MOODLE_DEMO_HREF } from "@/lib/demo/lms-journey";
import {
  PROFESSOR_JOURNEY_INTRO,
  PROFESSOR_JOURNEY_STEPS,
} from "@/lib/lti/professor-journey";

type Waiting = {
  handoffId: string;
  url: string;
};

function returnItemToLms(item: LtiDeepLinkCatalogItem) {
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/api/lti/deep-link";
  form.style.display = "none";
  for (const [name, value] of Object.entries(catalogItemFields(item))) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export function LtiDeepLinkIntro() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const editorRef = useRef<Window | null>(null);
  const returningRef = useRef(false);

  const finish = useCallback((item: LtiDeepLinkCatalogItem) => {
    if (returningRef.current) return;
    returningRef.current = true;
    returnItemToLms(item);
  }, []);

  const poll = useCallback(
    async (handoffId: string) => {
      const response = await fetch(`/api/lti/deep-link/handoff?id=${encodeURIComponent(handoffId)}`);
      if (!response.ok) return;
      const payload = await response.json().catch(() => ({}));
      if (payload.status === "complete" && payload.item) finish(payload.item);
      if (payload.status === "cancelled") setWaiting(null);
    },
    [finish],
  );

  useEffect(() => {
    if (!waiting) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const parsed = parseDeepLinkHandoffMessage(event.data, waiting.handoffId);
      if (parsed?.status === "complete" && parsed.item) finish(parsed.item);
    };
    window.addEventListener("message", onMessage);
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(deepLinkHandoffChannelName(waiting.handoffId));
      channel.onmessage = (event) => {
        const parsed = parseDeepLinkHandoffMessage(event.data, waiting.handoffId);
        if (parsed?.status === "complete" && parsed.item) finish(parsed.item);
      };
    } catch {
      channel = null;
    }
    const timer = window.setInterval(() => {
      void poll(waiting.handoffId);
    }, 2000);
    void poll(waiting.handoffId);
    return () => {
      window.removeEventListener("message", onMessage);
      channel?.close();
      window.clearInterval(timer);
    };
  }, [waiting, finish, poll]);

  async function openEditor() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/lti/deep-link/handoff", { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error?.message || "Could not open the editor");
      }
      const url = String(payload.url || "");
      const handoffId = String(payload.handoffId || "");
      if (!url || !handoffId) throw new Error("Could not open the editor");
      const opened = window.open(url, "us-lti-deep-link-editor");
      editorRef.current = opened;
      setWaiting({ handoffId, url });
      if (!opened) {
        setError("The browser blocked the new page. Allow pop-ups, then try again.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the editor");
    } finally {
      setBusy(false);
    }
  }

  function reopen() {
    if (!waiting) return;
    const opened = window.open(waiting.url, "us-lti-deep-link-editor");
    editorRef.current = opened;
    if (!opened) {
      setError("The browser blocked the new page. Allow pop-ups, then try again.");
    } else {
      setError("");
    }
  }

  async function cancel() {
    if (!waiting) return;
    setBusy(true);
    try {
      await fetch("/api/lti/deep-link/handoff", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: waiting.handoffId }),
      });
      editorRef.current = null;
      setWaiting(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="w-full bg-[var(--lti-bg)] px-3 py-3 sm:px-4 sm:py-4"
      data-lti-deep-link=""
      data-lti-deep-link-iframe=""
    >
      <div className="mx-auto flex w-full max-w-full flex-col gap-3">
        <div>
          <p className={LTI_LABEL}>Uncertain Systems</p>
          <h1 className="mt-1 font-serif text-xl">Add activity</h1>
        </div>

        {waiting ? (
          <section className={`${LTI_CARD} w-full`} data-lti-deep-link-waiting="">
            <p className={LTI_LABEL}>Editor open</p>
            <h2 className="mt-2 text-lg">Finish in the other tab</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--lti-muted)]">
              Add to course or pick an activity there. This window will send it back to the course.
            </p>
            {error ? <p className="mt-3 text-sm text-[var(--lti-danger)]">{error}</p> : null}
            <div className="mt-4 flex flex-col flex-wrap gap-2 sm:flex-row">
              <button type="button" className={`${LTI_BTN} w-full sm:w-auto`} onClick={reopen} disabled={busy}>
                Reopen the editor
              </button>
              <button
                type="button"
                className={`${LTI_BTN_SECONDARY} w-full sm:w-auto`}
                onClick={() => void cancel()}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </section>
        ) : (
          <section className={`${LTI_CARD} w-full`} data-lti-deep-link-intro="">
            {error ? <p className="mb-3 text-sm text-[var(--lti-danger)]">{error}</p> : null}
            <p className="text-sm leading-6 text-[var(--lti-muted)]">{PROFESSOR_JOURNEY_INTRO}</p>
            <button
              type="button"
              className={`${LTI_BTN} mt-4 w-full whitespace-normal sm:min-h-12 sm:w-auto sm:px-6`}
              onClick={() => void openEditor()}
              disabled={busy}
              data-lti-deep-link-open-editor=""
            >
              {busy ? "Opening…" : "Open the editor"}
            </button>
            <details className="mt-4" data-lti-deep-link-about="">
              <summary className="cursor-pointer text-sm text-[var(--lti-muted)]">
                How this activity works
              </summary>
              <ol
                className="mt-3 max-w-2xl list-decimal space-y-2 pl-5 text-sm leading-6 text-[var(--lti-muted)]"
                data-lti-professor-journey=""
              >
                {PROFESSOR_JOURNEY_STEPS.map((step) => (
                  <li key={step.id} data-lti-professor-journey-step={step.id}>
                    <span className="text-[var(--lti-fg)]">{step.title}.</span> {step.body}
                  </li>
                ))}
              </ol>
              <p className="mt-4 max-w-2xl text-xs leading-5 text-[var(--lti-subtle)]">
                Filmable demos with a seeded catalog problem, simulated student runs, and the group
                three readings: Moodle at{" "}
                <a
                  className="underline underline-offset-2"
                  href={PUBLIC_MOODLE_DEMO_HREF}
                  target="_blank"
                  rel="noreferrer noopener"
                  data-lti-moodle-demo=""
                >
                  {PUBLIC_MOODLE_DEMO_HREF.replace("https://", "")}
                </a>{" "}
                and Canvas LMS at{" "}
                <a
                  className="underline underline-offset-2"
                  href={PUBLIC_CANVAS_DEMO_HREF}
                  target="_blank"
                  rel="noreferrer noopener"
                  data-lti-canvas-demo=""
                >
                  {PUBLIC_CANVAS_DEMO_HREF.replace("https://", "")}
                </a>
                . More at{" "}
                <a
                  className="underline underline-offset-2"
                  href="https://www.uncertain.systems"
                  target="_blank"
                  rel="noreferrer noopener"
                  data-lti-uncertain-systems-site=""
                >
                  uncertain.systems
                </a>
                .
              </p>
            </details>
          </section>
        )}
      </div>
    </main>
  );
}
