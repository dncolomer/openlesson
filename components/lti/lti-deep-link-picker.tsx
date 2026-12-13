"use client";

import { useEffect, useRef, useState } from "react";
import { LtiCommandsAuthoring } from "@/components/lti/lti-commands-authoring";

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

const CARD = "console-copy rounded-none p-5 sm:p-6";
const LABEL = "font-mono text-[10px] uppercase tracking-[2px] text-[var(--lti-subtle)]";
const BTN = "lti-btn inline-flex h-10 items-center justify-center rounded-none px-4 text-sm font-medium";
const FIELD = "lti-field mt-2 w-full rounded-none px-4 py-2.5 text-sm";

export function LtiDeepLinkForbidden() {
  return (
    <main className="min-h-screen px-6 py-10" data-lti-deep-link-forbidden="">
      <div className="mx-auto max-w-2xl">
        <p className={LABEL}>Uncertain Systems</p>
        <h1 className="mt-2 font-serif text-2xl">Course staff only</h1>
        <p className="mt-2 text-sm text-[var(--lti-muted)]">
          Adding an activity is available to instructors and administrators.
        </p>
      </div>
    </main>
  );
}

export function LtiDeepLinkPicker() {
  const [error, setError] = useState("");
  const [protocols, setProtocols] = useState<CatalogProtocol[]>([]);
  const [regions, setRegions] = useState<CatalogRegion[]>([]);
  const createFormRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    void fetch("/api/lti/catalog")
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload?.error?.message || "Could not load catalog");
        }
        setProtocols(Array.isArray(payload.protocols) ? payload.protocols : []);
        setRegions(Array.isArray(payload.regions) ? payload.regions : []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load catalog"));
  }, []);

  return (
    <main className="min-h-screen px-6 py-10" data-lti-deep-link="">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <p className={LABEL}>Uncertain Systems</p>
          <h1 className="mt-2 font-serif text-2xl">Add to the course</h1>
          <p className="mt-1 text-sm text-[var(--lti-muted)]">
            Create a new problem, or pick a published protocol. Learners will open it from this
            activity.
          </p>
        </div>
        {error ? <p className="text-sm text-[var(--lti-danger)]">{error}</p> : null}

        <form
          ref={createFormRef}
          method="post"
          action="/api/lti/deep-link"
          className={CARD}
          data-lti-deep-link-create-problem=""
        >
          <input type="hidden" name="type" value="create_protocol" />
          <p className={LABEL}>New problem</p>
          <h2 className="mt-2 text-lg">Create and publish</h2>
          <p className="mt-1 text-sm text-[var(--lti-muted)]">
            Text only. Voice, camera, and file uploads stay off. The activity title matches the
            problem title.
          </p>
          <label className="mt-4 block">
            <span className={LABEL}>Title</span>
            <input
              className={FIELD}
              name="name"
              required
              maxLength={200}
              placeholder="Medical test Bayes"
            />
          </label>
          <label className="mt-4 block">
            <span className={LABEL}>Problem</span>
            <textarea
              className={`${FIELD} min-h-32 resize-y`}
              name="problem"
              required
              maxLength={8000}
              placeholder="A test is 99% accurate. Prevalence is 0.5%. What is P(disease | positive)?"
            />
          </label>
          <label className="mt-4 block">
            <span className={LABEL}>Note for learners (optional)</span>
            <textarea
              className={`${FIELD} min-h-20 resize-y`}
              name="note"
              maxLength={500}
              placeholder="Work on the canvas. Write the steps you take."
            />
          </label>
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
          <button type="submit" className={`${BTN} mt-4`}>
            Publish
          </button>
        </form>

        <section className={CARD} data-lti-deep-link-protocols="">
          <p className={LABEL}>Existing protocols</p>
          <ul className="mt-4 space-y-2">
            {protocols.length === 0 ? (
              <li className="text-sm text-[var(--lti-subtle)]">No published protocols in this organization.</li>
            ) : (
              protocols.map((protocol) => (
                <li key={protocol.id}>
                  <form method="post" action="/api/lti/deep-link" className="flex items-center justify-between gap-3">
                    <input type="hidden" name="type" value="protocol" />
                    <input type="hidden" name="id" value={protocol.id} />
                    <input type="hidden" name="name" value={protocol.name} />
                    <input type="hidden" name="publicToken" value={protocol.publicToken} />
                    <div>
                      <p className="text-sm">{protocol.name}</p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
                        {protocol.challenge || "Protocol"}
                      </p>
                    </div>
                    <button type="submit" className={BTN}>
                      Add
                    </button>
                  </form>
                </li>
              ))
            )}
          </ul>
        </section>

        <section className={CARD} data-lti-deep-link-regions="">
          <p className={LABEL}>Knowledge regions</p>
          <ul className="mt-4 space-y-2">
            {regions.length === 0 ? (
              <li className="text-sm text-[var(--lti-subtle)]">No knowledge regions yet.</li>
            ) : (
              regions.map((region) => (
                <li key={region.id}>
                  <form method="post" action="/api/lti/deep-link" className="flex items-center justify-between gap-3">
                    <input type="hidden" name="type" value="region" />
                    <input type="hidden" name="id" value={region.id} />
                    <input type="hidden" name="name" value={region.name} />
                    <input type="hidden" name="kind" value={region.kind} />
                    <div>
                      <p className="text-sm">{region.name}</p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lti-subtle)]">
                        {region.kind}
                      </p>
                    </div>
                    <button type="submit" className={BTN}>
                      Add
                    </button>
                  </form>
                </li>
              ))
            )}
          </ul>
        </section>

        <form method="post" action="/api/lti/deep-link" className={CARD} data-lti-deep-link-create="">
          <input type="hidden" name="type" value="create_region" />
          <p className={LABEL}>Knowledge region</p>
          <p className="mt-2 text-sm text-[var(--lti-muted)]">
            Run a simulation to create a knowledge region for this course.
          </p>
          <button type="submit" className={`${BTN} mt-4`}>
            Create knowledge region
          </button>
        </form>
      </div>
    </main>
  );
}
