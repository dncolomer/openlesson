"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useAudience, useTerms } from "@/components/audience/audience-provider";
import { FLOW_COUNTDOWN_MINUTES } from "@/lib/flow-countdown";
import { CanvasStatusCard } from "@/components/activity-editor/canvas-status-card";
import { LtiActivityComparison } from "@/components/lti/lti-activity-comparison";
import { LtiActivityReuseList } from "@/components/lti/lti-activity-reuse-list";
import { LtiClassMapPanel } from "@/components/lti/lti-class-map-panel";
import { UncertaintyTreePanel } from "@/components/uncertainty-tree/uncertainty-tree-panel";
import { LtiCommandsAuthoring } from "@/components/lti/lti-commands-authoring";
import {
  LTI_BTN,
  LTI_BTN_SECONDARY,
  LTI_CARD,
  LTI_FIELD,
  LTI_HINT,
  LTI_LABEL,
} from "@/components/lti/lti-deep-link-chrome";
import {
  activityEditorHasChallenge,
  canvasWorkIsReady,
  emptyActivityEditorDraft,
  emptyCanvasWorkState,
  parseActivityEditorDraftPayload,
  type ActivityCanvasWorkKind,
  type ActivityEditorDraftPayload,
} from "@/lib/activity-editor/draft";
import {
  activityEditorApiPath,
  activityEditorBoardPath,
  activityEditorReadyPath,
  activityEditorReferencePath,
} from "@/lib/activity-editor/paths";
import {
  ACTIVITY_EDITOR_POLL_MS,
  activityEditorChannelName,
  activityEditorSyncMessage,
  parseActivityEditorSyncMessage,
  publishActivityEditorSync,
} from "@/lib/activity-editor/sync";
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
  embeddingsProblemId?: string;
};

type CatalogHostProblem = {
  type: "catalog_problem";
  id: string;
  name: string;
  challenge?: string;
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

function applyDraftToForm(form: HTMLFormElement | null, draft: ActivityEditorDraftPayload) {
  if (!form) return;
  const set = (name: string, value: string) => {
    const field = form.elements.namedItem(name);
    if (field && "value" in field && !("length" in field && typeof field !== "string")) {
      (field as { value: string }).value = value;
    }
  };
  if (draft.name) set("name", draft.name);
  if (draft.problem) set("problem", draft.problem);
  if (draft.note) set("note", draft.note);
  if (draft.durationMinutes) set("durationMinutes", draft.durationMinutes);
  if (draft.reference.durationMinutes != null) {
    set("referenceDurationMinutes", String(draft.reference.durationMinutes));
  }
}

const CREATE_FORM_ID = "activity-editor-create";

export function ActivityEditor({
  draftToken,
  initialDraft,
  handoffToken,
  handoffId,
  initialReuseOpen = false,
  initialCommandsJson = "",
}: {
  draftToken?: string;
  initialDraft?: ActivityEditorDraftPayload;
  handoffToken?: string;
  handoffId?: string;
  initialReuseOpen?: boolean;
  initialCommandsJson?: string;
} = {}) {
  const terms = useTerms();
  const audience = useAudience();
  const hosted = audience === "signed";
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [protocols, setProtocols] = useState<CatalogProtocol[]>([]);
  const [catalogProblems, setCatalogProblems] = useState<CatalogHostProblem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [viewedProblemId, setViewedProblemId] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [reuseOpen, setReuseOpen] = useState(initialReuseOpen);
  const [prepareOpen, setPrepareOpen] = useState(
    Boolean(initialDraft && (initialDraft.board.status !== "idle" || canvasWorkIsReady(initialDraft.board))),
  );
  const [draft, setDraft] = useState<ActivityEditorDraftPayload>(
    initialDraft ||
      emptyActivityEditorDraft({
        handoffToken: handoffToken || "",
        handoffId: handoffId || "",
        commands: initialCommandsJson,
      }),
  );
  const [blocked, setBlocked] = useState<{ board: boolean; reference: boolean }>({
    board: false,
    reference: false,
  });
  const [classMapContents, setClassMapContents] = useState({
    simulatedClass: false,
    aiUse: false,
    referenceSolution: Boolean(initialDraft && canvasWorkIsReady(initialDraft.reference)),
  });
  const createFormRef = useRef<HTMLFormElement | null>(null);
  const token = String(draftToken || "").trim();
  const resolvedHandoff = handoffToken || draft.handoffToken;
  const resolvedHandoffId = handoffId || draft.handoffId;
  const editor = Boolean(resolvedHandoff);
  const onClassMapContents = useCallback(
    (contents: typeof classMapContents) => {
      setClassMapContents({
        ...contents,
        referenceSolution: contents.referenceSolution || canvasWorkIsReady(draft.reference),
      });
    },
    [draft.reference],
  );

  const persistPatch = useCallback(
    async (patch: Record<string, unknown>, event: "updated" | "saved-board" | "saved-reference" | "discarded" = "updated") => {
      if (!token) {
        setDraft((current) => ({ ...current, ...parseActivityEditorDraftPayload({ ...current, ...patch }) }));
        return null;
      }
      const response = await fetch(activityEditorApiPath(token), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error?.message || "Could not save the draft");
      const next = parseActivityEditorDraftPayload(payload.draft);
      setDraft(next);
      publishActivityEditorSync(
        activityEditorSyncMessage({ draftToken: token, revision: next.revision, event }),
      );
      return next;
    },
    [token],
  );

  const refreshDraft = useCallback(async () => {
    if (!token) return;
    const response = await fetch(activityEditorApiPath(token));
    if (!response.ok) return;
    const payload = await response.json().catch(() => ({}));
    const next = parseActivityEditorDraftPayload(payload.draft);
    setDraft(next);
    applyDraftToForm(createFormRef.current, next);
    setClassMapContents((current) => ({
      ...current,
      referenceSolution: current.referenceSolution || canvasWorkIsReady(next.reference),
    }));
    if (next.board.status !== "idle" || canvasWorkIsReady(next.board)) setPrepareOpen(true);
  }, [token]);

  useEffect(() => {
    const headers: HeadersInit = {};
    if (resolvedHandoff) headers.Authorization = `Bearer ${resolvedHandoff}`;
    void fetch("/api/lti/catalog", {
      headers,
      credentials: resolvedHandoff ? "omit" : "same-origin",
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (response.status === 403 && !resolvedHandoff) {
            setProtocols([]);
            return;
          }
          throw new Error(payload?.error?.message || "Could not load catalog");
        }
        setProtocols(Array.isArray(payload.protocols) ? payload.protocols : []);
        setCatalogProblems(Array.isArray(payload.catalogProblems) ? payload.catalogProblems : []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load catalog"))
      .finally(() => setCatalogLoading(false));
  }, [resolvedHandoff]);

  useEffect(() => {
    if (!token) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (parseActivityEditorSyncMessage(event.data, token)) void refreshDraft();
    };
    window.addEventListener("message", onMessage);
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(activityEditorChannelName(token));
      channel.onmessage = (event) => {
        if (parseActivityEditorSyncMessage(event.data, token)) void refreshDraft();
      };
    } catch {
      channel = null;
    }
    const timer = window.setInterval(() => {
      void refreshDraft();
    }, ACTIVITY_EDITOR_POLL_MS);
    return () => {
      window.removeEventListener("message", onMessage);
      channel?.close();
      window.clearInterval(timer);
    };
  }, [refreshDraft, token]);

  function snapshotForm(): Record<string, unknown> {
    const form = createFormRef.current;
    if (!form) return {};
    const body = formBody(form);
    const referenceDurationRaw = String(body.referenceDurationMinutes || "").trim();
    const referenceDurationMinutes = referenceDurationRaw
      ? Number(referenceDurationRaw)
      : null;
    return {
      name: body.name || "",
      problem: body.problem || "",
      note: body.note || "",
      commands: body.commands || "",
      durationMinutes: body.durationMinutes || draft.durationMinutes || "15",
      reference: {
        ...draft.reference,
        durationMinutes:
          referenceDurationMinutes != null && Number.isFinite(referenceDurationMinutes)
            ? referenceDurationMinutes
            : null,
      },
    };
  }

  function openWork(kind: ActivityCanvasWorkKind, redo = false) {
    if (!token) {
      setError("This editor needs a saved draft before the canvas can open in another tab.");
      return;
    }
    const href = kind === "board" ? activityEditorBoardPath(token) : activityEditorReferencePath(token);
    const opened = window.open(href, `us-activity-${kind}-${token}`);
    setBlocked((current) => ({ ...current, [kind]: !opened }));
    if (kind === "board") setPrepareOpen(true);
    void persistPatch(
      {
        ...snapshotForm(),
        [kind]: {
          ...(redo ? emptyCanvasWorkState() : draft[kind]),
          status: "open",
        },
      },
      "updated",
    ).catch((err) => setError(err instanceof Error ? err.message : "Could not open the canvas"));
  }

  async function removeWork(kind: ActivityCanvasWorkKind) {
    try {
      await persistPatch({ [kind]: emptyCanvasWorkState() }, "discarded");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this");
    }
  }

  async function submitViaHandoff(event: FormEvent<HTMLFormElement>) {
    if (!resolvedHandoff) return;
    event.preventDefault();
    const body = formBody(event.currentTarget);
    if (!activityEditorHasChallenge({ ...draft, problem: body.problem || draft.problem })) {
      setError(terms.challengeRequired);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (token) {
        await persistPatch(snapshotForm());
      }
      const response = await fetch("/api/lti/deep-link/handoff/complete", {
        method: "POST",
        credentials: "omit",
        headers: {
          Authorization: `Bearer ${resolvedHandoff}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ ...body, draftToken: token }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error?.message || terms.addActivityError);
      }
      const item = payload.item as LtiDeepLinkCatalogItem | undefined;
      if (resolvedHandoffId && item) notifyHandoffComplete(resolvedHandoffId, item);
      const summaryUrl =
        typeof (payload as { summary_url?: unknown }).summary_url === "string"
          ? String((payload as { summary_url?: string }).summary_url).trim()
          : token
            ? activityEditorReadyPath(token)
            : "";
      if (hosted && summaryUrl) {
        window.location.assign(summaryUrl);
        return;
      }
      const returnUrl =
        typeof (payload as { return_url?: unknown }).return_url === "string"
          ? String((payload as { return_url?: string }).return_url).trim()
          : "";
      if (!hosted && returnUrl) {
        window.location.assign(returnUrl);
        return;
      }
      setDone(true);
      window.setTimeout(() => {
        try {
          window.close();
        } catch {
          // stay on the done screen
        }
      }, 400);
    } catch (err) {
      setError(err instanceof Error ? err.message : terms.addActivityError);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="min-h-full bg-[var(--lti-bg)] px-4 py-6 sm:px-6 sm:py-10" data-lti-deep-link-done="">
        <div className="mx-auto w-full max-w-2xl">
          <p className={LTI_LABEL}>Uncertain Systems</p>
          <h1 className="mt-2 font-serif text-2xl">Done, you can close this tab</h1>
          <p className="mt-2 text-sm text-[var(--lti-muted)]">
            {terms.addActivityDone}
          </p>
        </div>
      </main>
    );
  }

  const boardHref = token ? activityEditorBoardPath(token) : "#";
  const referenceHref = token ? activityEditorReferencePath(token) : "#";
  const problemRequired = !canvasWorkIsReady(draft.board);

  return (
    <main
      className="min-h-full bg-[var(--lti-bg)]"
      data-lti-deep-link=""
      data-activity-editor=""
      data-lti-deep-link-editor={editor ? "" : undefined}
    >
      <header className="sticky top-0 z-20 border-b border-[var(--lti-border)] bg-[var(--lti-bg)]">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <p className={LTI_LABEL}>Uncertain Systems</p>
            <h1 className="font-serif text-xl sm:truncate sm:text-2xl">Pick or create a catalog problem</h1>
          </div>
          <div className="sm:shrink-0" data-lti-deep-link-publish="">
            <button
              type="submit"
              form={CREATE_FORM_ID}
              className={`${LTI_BTN} w-full sm:w-auto`}
              disabled={busy}
            >
              {busy ? "Adding…" : terms.addActivity}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <p className="text-sm leading-6 text-[var(--lti-muted)]">{terms.editorIntro}</p>
        {error ? <p className="text-sm text-[var(--lti-danger)]">{error}</p> : null}

          <form
            id={CREATE_FORM_ID}
            ref={createFormRef}
            method="post"
            action="/api/lti/deep-link"
            className={`${LTI_CARD} flex min-w-0 flex-col gap-8`}
            data-lti-deep-link-create-problem=""
            onSubmit={editor ? submitViaHandoff : undefined}
            onBlur={() => {
              if (!token) return;
              void persistPatch(snapshotForm()).catch(() => undefined);
            }}
          >
            <input type="hidden" name="type" value="create_protocol" />
            {token ? <input type="hidden" name="draftToken" value={token} /> : null}
            <section className="space-y-4">
            <p className={LTI_LABEL}>Start from an existing activity</p>
            <div
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
              data-lti-start-options=""
            >
              <button
                type="button"
                className={`flex min-h-24 flex-col justify-center gap-1 border px-3 py-3 text-left ${
                  catalogOpen
                    ? "border-[var(--lti-fg)] bg-[var(--lti-input-bg)]"
                    : "border-[var(--lti-border)] bg-[var(--lti-input-bg)]"
                }`}
                aria-pressed={catalogOpen}
                aria-expanded={catalogOpen}
                data-lti-public-catalog=""
                onClick={() => {
                  setCatalogOpen((open) => !open);
                  if (!catalogOpen) setReuseOpen(false);
                }}
              >
                <span className="text-sm leading-5">Pick a ready problem from the catalog</span>
                <span className="text-xs leading-5 text-[var(--lti-muted)]">
                  Ready problems already have a reference, a tree, and a small labelled set.
                </span>
              </button>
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
                onClick={() => {
                  setReuseOpen((open) => !open);
                  if (!reuseOpen) setCatalogOpen(false);
                }}
              >
                <span className="text-sm leading-5">Reuse one of your existing activities</span>
                <span className="text-xs leading-5 text-[var(--lti-muted)]">
                  {terms.reuseHint}
                </span>
              </button>
              <button
                type="button"
                className={`flex min-h-24 flex-col justify-center gap-1 border px-3 py-3 text-left ${
                  prepareOpen
                    ? "border-[var(--lti-fg)] bg-[var(--lti-input-bg)]"
                    : "border-[var(--lti-border)] bg-[var(--lti-input-bg)]"
                }`}
                aria-pressed={prepareOpen}
                aria-expanded={prepareOpen}
                data-activity-prepare-canvas=""
                onClick={() => setPrepareOpen((open) => !open)}
              >
                <span className="text-sm leading-5">Starting board (optional)</span>
                <span className="text-xs leading-5 text-[var(--lti-muted)]">
                  {terms.prepareCanvasHint}
                </span>
              </button>
            </div>
            {catalogOpen ? (
              <div className="mt-4" data-lti-public-catalog-list="">
                {catalogLoading ? (
                  <p className={LTI_HINT}>Loading catalog…</p>
                ) : catalogProblems.length === 0 ? (
                  <p className={LTI_HINT} data-lti-public-catalog-empty="">
                    No ready catalog problems yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--lti-border)] border border-[var(--lti-border)]">
                    {catalogProblems.map((problem) => (
                      <form
                        key={problem.id}
                        method="post"
                        action="/api/lti/deep-link"
                        className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center"
                        onSubmit={editor ? submitViaHandoff : undefined}
                      >
                        <input type="hidden" name="type" value="catalog_problem" />
                        <input type="hidden" name="embeddingsProblemId" value={problem.id} />
                        <input type="hidden" name="id" value={problem.id} />
                        <input type="hidden" name="name" value={problem.name} />
                        <input type="hidden" name="problem" value={problem.challenge || problem.name} />
                        {token ? <input type="hidden" name="draftToken" value={token} /> : null}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm">{problem.name}</p>
                          {problem.challenge ? (
                            <p className="truncate text-xs text-[var(--lti-muted)]">{problem.challenge}</p>
                          ) : null}
                        </div>
                        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
                          <button
                            type="button"
                            className={`${LTI_BTN_SECONDARY} w-full sm:w-auto`}
                            data-uncertainty-tree-view-open=""
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              setViewedProblemId(problem.id);
                            }}
                          >
                            View tree
                          </button>
                          <button
                            type="submit"
                            className={`${LTI_BTN_SECONDARY} w-full sm:w-auto`}
                            disabled={busy}
                            data-lti-catalog-select=""
                          >
                            Select
                          </button>
                        </div>
                      </form>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
            {reuseOpen ? (
              <div className="mt-4" data-lti-reuse-panel="">
                <LtiActivityReuseList
                  activities={protocols}
                  loading={catalogLoading}
                  selectedId={selectedActivityId}
                  onSelect={setSelectedActivityId}
                  onViewTree={(problemId) => setViewedProblemId(problemId)}
                  busy={busy}
                  editor={editor}
                  embedded
                  onSubmit={editor ? submitViaHandoff : undefined}
                />
              </div>
            ) : null}
            {prepareOpen ? (
              <div className="mt-4">
                <CanvasStatusCard
                  kind="board"
                  work={draft.board}
                  href={boardHref}
                  blocked={blocked.board}
                  onOpen={() => openWork("board")}
                  onRedo={() => openWork("board", true)}
                  onRemove={() => void removeWork("board")}
                />
              </div>
            ) : null}
            </section>
            <section className="space-y-4 border-t border-[var(--lti-border)] pt-8">
            <p className={LTI_LABEL}>Create a new activity</p>
            <h2 className="text-lg">The task</h2>
            <p className={LTI_HINT}>Text only; voice, camera and file uploads stay off.</p>
            <label className="block">
              <span className={LTI_LABEL}>Activity title</span>
              <input
                className={LTI_FIELD}
                name="name"
                required
                maxLength={200}
                defaultValue={draft.name}
                placeholder="Medical test Bayes"
              />
            </label>
            <label className="block">
              <span className={LTI_LABEL}>{terms.whatUsersSolve}</span>
              <textarea
                className={`${LTI_FIELD} min-h-32 resize-y`}
                name="problem"
                required={problemRequired}
                maxLength={8000}
                defaultValue={draft.problem}
                placeholder="A test is 99% accurate. Prevalence is 0.5%. What is P(disease | positive)?"
              />
            </label>
            <label className="block">
              <span className={LTI_LABEL}>{terms.instructionsForUsers}</span>
              <textarea
                className={`${LTI_FIELD} min-h-20 resize-y`}
                name="note"
                maxLength={500}
                defaultValue={draft.note}
                placeholder="Work on the canvas. Write the steps you take."
              />
            </label>
            </section>
            <section className="border-t border-[var(--lti-border)] pt-8">
              <LtiCommandsAuthoring
                getTitle={() => {
                  const field = createFormRef.current?.elements.namedItem("name");
                  return field && "value" in field ? String(field.value) : "";
                }}
                getProblem={() => {
                  const field = createFormRef.current?.elements.namedItem("problem");
                  return field && "value" in field ? String(field.value) : "";
                }}
                initialJson={initialCommandsJson || draft.commands}
              />
            </section>
            <section className="space-y-4 border-t border-[var(--lti-border)] pt-8" data-activity-exercise-time="">
              <div>
                <p className={LTI_LABEL}>Time limit</p>
                <h2 className="mt-2 text-lg">{terms.exerciseTimeLimit}</h2>
                <p className={`${LTI_HINT} mt-2`}>{terms.exerciseTimeLimitHint}</p>
              </div>
              <label className="block">
                <span className="sr-only">{terms.exerciseTimeLimit}</span>
                <select
                  className={LTI_FIELD}
                  name="durationMinutes"
                  defaultValue={draft.durationMinutes || "15"}
                  required
                >
                  {FLOW_COUNTDOWN_MINUTES.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutes
                    </option>
                  ))}
                </select>
              </label>
            </section>
            <section className="border-t border-[var(--lti-border)] pt-8">
              <LtiActivityComparison
                onContentsChange={onClassMapContents}
                referenceWork={draft.reference}
                referenceHref={referenceHref}
                referenceBlocked={blocked.reference}
                onOpenReference={() => openWork("reference")}
                onRedoReference={() => openWork("reference", true)}
                onRemoveReference={() => void removeWork("reference")}
              />
            </section>
            <div className="flex justify-end border-t border-[var(--lti-border)] pt-6">
              <button type="submit" className={`${LTI_BTN} w-full sm:w-auto`} disabled={busy}>
                {busy ? "Adding…" : terms.addActivity}
              </button>
            </div>
          </form>

          <div className="flex min-w-0 flex-col gap-5">
            <UncertaintyTreePanel
              problemId={viewedProblemId}
              handoffToken={resolvedHandoff}
            />
            <LtiClassMapPanel
              contents={{
                ...classMapContents,
                referenceSolution: classMapContents.referenceSolution || canvasWorkIsReady(draft.reference),
                realStudents: false,
              }}
            />
          </div>
      </div>
    </main>
  );
}
