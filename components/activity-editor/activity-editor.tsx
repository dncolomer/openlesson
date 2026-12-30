"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useAudience, useTerms } from "@/components/audience/audience-provider";
import { ActivityLanguageSelect } from "@/components/activity-editor/activity-language-select";
import { ActivityWizardStepper } from "@/components/activity-editor/activity-wizard-stepper";
import {
  AE_BTN,
  AE_BTN_SECONDARY,
  AE_CARD,
  AE_FIELD,
  AE_HINT,
  AE_LABEL,
} from "@/components/activity-editor/authoring-chrome";
import { CanvasStatusCard } from "@/components/activity-editor/canvas-status-card";
import { HostedAppearanceToggle, useHostedAppearance } from "@/components/hosted-appearance-shell";
import { LaunchReturnButton } from "@/components/launch/launch-return-button";
import { LtiActivityComparison } from "@/components/lti/lti-activity-comparison";
import { LtiActivityReuseList } from "@/components/lti/lti-activity-reuse-list";
import { LtiCommandsAuthoring } from "@/components/lti/lti-commands-authoring";
import { TagChips } from "@/components/activity-editor/tag-chips";
import { UncertaintyTreePanel } from "@/components/uncertainty-tree/uncertainty-tree-panel";
import {
  activityEditorAuthorFieldsFrom,
  activityEditorHasChallenge,
  activityEditorSourceActivityId,
  applyRemoteActivityEditorDraft,
  canvasWorkIsReady,
  emptyActivityEditorDraft,
  emptyCanvasWorkState,
  incomingActivityEditorDraftIsStale,
  parseActivityEditorDraftPayload,
  type ActivityCanvasWorkKind,
  type ActivityEditorAuthorFields,
  type ActivityEditorDraftPayload,
} from "@/lib/activity-editor/draft";
import { coerceActivityEditorLocale } from "@/lib/activity-editor/languages";
import {
  activityEditorApiPath,
  activityEditorBoardPath,
  activityEditorReadyPath,
  activityEditorReferencePath,
} from "@/lib/activity-editor/paths";
import {
  activityEditorLanguageLabel,
  activityEditorTimeLimitLabel,
  activityEditorToolsSummary,
} from "@/lib/activity-editor/summary";
import {
  ACTIVITY_EDITOR_AUTOSAVE_MS,
  ACTIVITY_EDITOR_POLL_MS,
  activityEditorChannelName,
  activityEditorSyncMessage,
  parseActivityEditorSyncMessage,
  publishActivityEditorSync,
} from "@/lib/activity-editor/sync";
import {
  ACTIVITY_EDITOR_WIZARD_STEPS,
  activityEditorWizardStep,
  type ActivityEditorWizardStepId,
} from "@/lib/activity-editor/wizard";
import { FLOW_COUNTDOWN_MINUTES } from "@/lib/flow-countdown";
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
  tags?: string[];
  version?: number | null;
  visibility?: string | null;
  draftDiffers?: boolean;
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

type AuthorSaveState = "idle" | "pending" | "saving" | "saved" | "error";

function authorSaveLabel(state: AuthorSaveState): string {
  if (state === "pending" || state === "saving") return "Saving…";
  if (state === "saved") return "Saved";
  if (state === "error") return "Could not save";
  return "";
}

export type ActivityEditorProps = {
  draftToken?: string;
  initialDraft?: ActivityEditorDraftPayload;
  handoffToken?: string;
  handoffId?: string;
  initialReuseOpen?: boolean;
  initialCatalogOpen?: boolean;
  initialCommandsJson?: string;
  initialCatalogProblems?: CatalogHostProblem[];
  initialAvailableTags?: string[];
  initialStep?: ActivityEditorWizardStepId;
};

export function ActivityEditor({
  draftToken,
  initialDraft,
  handoffToken,
  handoffId,
  initialReuseOpen = false,
  initialCatalogOpen = false,
  initialCommandsJson = "",
  initialCatalogProblems,
  initialAvailableTags,
  initialStep,
}: ActivityEditorProps) {
  const terms = useTerms();
  const audience = useAudience();
  const hosted = audience === "signed";
  const { appearance } = useHostedAppearance();
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<ActivityEditorWizardStepId>(
    activityEditorWizardStep(initialStep || 1),
  );
  const [maxReached, setMaxReached] = useState<ActivityEditorWizardStepId>(
    activityEditorWizardStep(initialStep || 1),
  );
  const [protocols, setProtocols] = useState<CatalogProtocol[]>([]);
  const [catalogProblems, setCatalogProblems] = useState<CatalogHostProblem[]>(
    initialCatalogProblems || [],
  );
  const [catalogLoading, setCatalogLoading] = useState(!initialCatalogProblems);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogTag, setCatalogTag] = useState("");
  const [availableTags, setAvailableTags] = useState<string[]>(initialAvailableTags || []);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [viewedProblemId, setViewedProblemId] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(initialCatalogOpen);
  const [reuseOpen, setReuseOpen] = useState(initialReuseOpen);
  const [draft, setDraft] = useState<ActivityEditorDraftPayload>(
    initialDraft ||
      emptyActivityEditorDraft({
        handoffToken: handoffToken || "",
        handoffId: handoffId || "",
        commands: initialCommandsJson,
      }),
  );
  const [fields, setFields] = useState<ActivityEditorAuthorFields>(() =>
    activityEditorAuthorFieldsFrom(
      initialDraft ||
        emptyActivityEditorDraft({
          handoffToken: handoffToken || "",
          handoffId: handoffId || "",
          commands: initialCommandsJson,
        }),
    ),
  );
  const [language, setLanguage] = useState(() =>
    coerceActivityEditorLocale(initialDraft?.conversationLanguage),
  );
  const [saveState, setSaveState] = useState<AuthorSaveState>("idle");
  const [blocked, setBlocked] = useState<{ board: boolean; reference: boolean }>({
    board: false,
    reference: false,
  });
  const createFormRef = useRef<HTMLFormElement | null>(null);
  const fieldsRef = useRef(fields);
  const languageRef = useRef(language);
  const draftRef = useRef(draft);
  const lastAppliedRevisionRef = useRef(draft.revision);
  const refreshGenerationRef = useRef(0);
  const saveTimerRef = useRef<number | null>(null);
  fieldsRef.current = fields;
  languageRef.current = language;
  draftRef.current = draft;
  const token = String(draftToken || "").trim();
  const resolvedHandoff = handoffToken || draft.handoffToken;
  const resolvedHandoffId = handoffId || draft.handoffId;
  const sourceActivityId = activityEditorSourceActivityId(draft);
  const editing = Boolean(sourceActivityId);
  const editor = Boolean(resolvedHandoff) || Boolean(token);

  const persistChainRef = useRef(Promise.resolve());
  const persistPatch = useCallback(
    async (patch: Record<string, unknown>, event: "updated" | "saved-board" | "saved-reference" | "discarded" = "updated") => {
      const run = async () => {
        const liveAuthor = () => ({
          ...fieldsRef.current,
          conversationLanguage: languageRef.current,
        });
        if (!token) {
          setDraft((current) =>
            applyRemoteActivityEditorDraft(
              current,
              parseActivityEditorDraftPayload({ ...current, ...patch }),
              liveAuthor(),
            ),
          );
          if (saveTimerRef.current == null) setSaveState("saved");
          return null;
        }
        setSaveState("saving");
        refreshGenerationRef.current += 1;
        const response = await fetch(activityEditorApiPath(token), {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(patch),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload?.error?.message || "Could not save the draft");
        const next = parseActivityEditorDraftPayload(payload.draft);
        lastAppliedRevisionRef.current = Math.max(lastAppliedRevisionRef.current, next.revision);
        setDraft((current) => applyRemoteActivityEditorDraft(current, next, liveAuthor()));
        publishActivityEditorSync(
          activityEditorSyncMessage({ draftToken: token, revision: next.revision, event }),
        );
        if (saveTimerRef.current == null) setSaveState("saved");
        return next;
      };
      const guarded = async () => {
        try {
          return await run();
        } catch (err) {
          setSaveState("error");
          throw err;
        }
      };
      const pending = persistChainRef.current.then(guarded, guarded);
      persistChainRef.current = pending.then(
        () => undefined,
        () => undefined,
      );
      return pending;
    },
    [token],
  );

  const refreshDraft = useCallback(async () => {
    if (!token) return;
    const generation = refreshGenerationRef.current + 1;
    refreshGenerationRef.current = generation;
    const response = await fetch(activityEditorApiPath(token));
    if (generation !== refreshGenerationRef.current) return;
    if (!response.ok) return;
    const payload = await response.json().catch(() => ({}));
    const next = parseActivityEditorDraftPayload(payload.draft);
    if (incomingActivityEditorDraftIsStale(next.revision, lastAppliedRevisionRef.current)) return;
    lastAppliedRevisionRef.current = Math.max(lastAppliedRevisionRef.current, next.revision);
    const author = {
      ...fieldsRef.current,
      conversationLanguage: languageRef.current,
    };
    setDraft((current) => applyRemoteActivityEditorDraft(current, next, author));
  }, [token]);

  useEffect(() => {
    const headers: HeadersInit = {};
    if (resolvedHandoff) headers.Authorization = `Bearer ${resolvedHandoff}`;
    const params = new URLSearchParams();
    if (catalogQuery.trim()) params.set("q", catalogQuery.trim());
    if (catalogTag.trim()) params.set("tags", catalogTag.trim());
    const query = params.toString();
    void fetch(`/api/lti/catalog${query ? `?${query}` : ""}`, {
      headers,
      credentials: resolvedHandoff ? "omit" : "same-origin",
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (response.status === 403 && !resolvedHandoff) {
            setProtocols([]);
            setCatalogProblems([]);
            return;
          }
          throw new Error(payload?.error?.message || "Could not load catalog");
        }
        setProtocols(Array.isArray(payload.protocols) ? payload.protocols : []);
        setCatalogProblems(Array.isArray(payload.catalogProblems) ? payload.catalogProblems : []);
        const tags = Array.isArray(payload.tags)
          ? payload.tags
              .map((row: { tag?: string } | string) =>
                typeof row === "string" ? row : String(row.tag || ""),
              )
              .filter(Boolean)
          : [];
        setAvailableTags(tags);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load catalog"))
      .finally(() => setCatalogLoading(false));
  }, [resolvedHandoff, catalogQuery, catalogTag]);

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
    const body = form ? formBody(form) : {};
    const live = fieldsRef.current;
    const currentDraft = draftRef.current;
    const referenceDurationRaw = String(body.referenceDurationMinutes || "").trim();
    const referenceDurationMinutes = referenceDurationRaw ? Number(referenceDurationRaw) : null;
    return {
      name: live.name,
      problem: live.problem,
      note: live.note,
      tags: currentDraft.tags,
      commands: live.commands || body.commands || currentDraft.commands || "",
      durationMinutes: live.durationMinutes || currentDraft.durationMinutes || "15",
      conversationLanguage: languageRef.current,
      reference: {
        ...currentDraft.reference,
        durationMinutes:
          referenceDurationMinutes != null && Number.isFinite(referenceDurationMinutes)
            ? referenceDurationMinutes
            : null,
      },
    };
  }

  function currentChallengeDraft(): ActivityEditorDraftPayload {
    return parseActivityEditorDraftPayload({
      ...draft,
      ...snapshotForm(),
      conversationLanguage: languageRef.current,
    });
  }

  const flushSave = useCallback(() => {
    if (saveTimerRef.current != null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!token) {
      setSaveState("saved");
      return;
    }
    void persistPatch(snapshotForm()).catch(() => setSaveState("error"));
  }, [persistPatch, token]);

  const scheduleSave = useCallback(() => {
    setSaveState("pending");
    if (saveTimerRef.current != null) window.clearTimeout(saveTimerRef.current);
    if (!token) {
      setSaveState("saved");
      return;
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      flushSave();
    }, ACTIVITY_EDITOR_AUTOSAVE_MS);
  }, [flushSave, token]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current != null) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  function updateAuthorField<K extends keyof ActivityEditorAuthorFields>(
    key: K,
    value: ActivityEditorAuthorFields[K],
  ) {
    setFields((current) => {
      const next = { ...current, [key]: value };
      fieldsRef.current = next;
      return next;
    });
    scheduleSave();
  }

  function step1Issue(): string {
    const current = currentChallengeDraft();
    if (!String(current.name || "").trim()) return "Activity title is required.";
    if (!activityEditorHasChallenge(current)) return terms.challengeRequired;
    return "";
  }

  function goToStep(next: ActivityEditorWizardStepId) {
    flushSave();
    if (next > step) {
      const issue = step1Issue();
      if (issue) {
        setError(issue);
        setStep(1);
        return;
      }
    }
    setError("");
    setStep(next);
    setMaxReached((current) => (next > current ? next : current));
  }

  async function openWork(kind: ActivityCanvasWorkKind, redo = false) {
    if (!token) {
      setError("This editor needs a saved draft before the canvas can open in another tab.");
      return;
    }
    const href = kind === "board" ? activityEditorBoardPath(token) : activityEditorReferencePath(token);
    if (kind === "board") goToStep(2);
    try {
      await persistPatch(
        {
          ...snapshotForm(),
          [kind]: {
            ...(redo ? emptyCanvasWorkState() : draft[kind]),
            status: "open",
          },
        },
        "updated",
      );
      const opened = window.open(href, `us-activity-${kind}-${token}`);
      setBlocked((current) => ({ ...current, [kind]: !opened }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the canvas");
    }
  }

  async function removeWork(kind: ActivityCanvasWorkKind) {
    try {
      await persistPatch({ [kind]: emptyCanvasWorkState() }, "discarded");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this");
    }
  }

  async function submitViaHandoff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = formBody(event.currentTarget);
    if (!activityEditorHasChallenge({ ...draft, problem: body.problem || fields.problem })) {
      setError(terms.challengeRequired);
      setStep(1);
      return;
    }
    if (!String(body.name || fields.name || "").trim()) {
      setError("Activity title is required.");
      setStep(1);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (token) {
        await persistPatch(snapshotForm());
      }
      const payloadBody = {
        ...body,
        draftToken: token,
        conversationLanguage: language,
        ...(sourceActivityId
          ? { type: "update_protocol", activity_id: sourceActivityId }
          : { type: "create_protocol" }),
      };
      const response = resolvedHandoff
        ? await fetch("/api/lti/deep-link/handoff/complete", {
            method: "POST",
            credentials: "omit",
            headers: {
              Authorization: `Bearer ${resolvedHandoff}`,
              "content-type": "application/json",
            },
            body: JSON.stringify(payloadBody),
          })
        : await fetch(token ? `${activityEditorApiPath(token)}/publish` : "/api/editor/missing/publish", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payloadBody),
          });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          payload?.error?.message || (editing ? terms.saveActivityError : terms.addActivityError),
        );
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
      setError(err instanceof Error ? err.message : editing ? terms.saveActivityError : terms.addActivityError);
    } finally {
      setBusy(false);
    }
  }

  function onCreateFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (step !== 3) {
      event.preventDefault();
      goToStep(activityEditorWizardStep(step + 1));
      return;
    }
    if (editor) {
      void submitViaHandoff(event);
    }
  }

  if (done) {
    return (
      <main
        className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
        data-public-knowledge-region-shell=""
        data-region-theme={appearance}
        data-lti-deep-link-done=""
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0 max-w-3xl">
              <p className={AE_LABEL}>Uncertain Systems</p>
              <h1 className="mt-2 font-serif text-4xl text-[var(--kr-ink)] sm:text-5xl">
                Done, you can close this tab
              </h1>
              <p className="mt-3 text-base text-[var(--kr-ink-secondary)]">{terms.addActivityDone}</p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <LaunchReturnButton
                mode="leave"
                className={`${AE_BTN_SECONDARY} h-9 px-3 text-xs`}
              />
              <HostedAppearanceToggle className="hosted-appearance-toggle shrink-0" inline />
            </div>
          </header>
        </div>
      </main>
    );
  }

  const boardHref = token ? activityEditorBoardPath(token) : "#";
  const referenceHref = token ? activityEditorReferencePath(token) : "#";
  const problemRequired = !canvasWorkIsReady(draft.board);
  const current = currentChallengeDraft();
  const summaryTools = activityEditorToolsSummary(current.commands || draft.commands);

  return (
    <main
      className="min-h-screen bg-[var(--kr-bg)] text-[var(--kr-ink)]"
      data-public-knowledge-region-shell=""
      data-region-theme={appearance}
      data-lti-deep-link=""
      data-activity-editor=""
      data-activity-wizard=""
      data-activity-wizard-step={step}
      data-lti-deep-link-editor={editor ? "" : undefined}
      data-activity-editor-editing={editing ? "" : undefined}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:gap-10 lg:px-8 lg:py-20">
        <header className="flex items-start justify-between gap-4 sm:gap-6">
          <div className="min-w-0 max-w-3xl">
            <p className={AE_LABEL}>Uncertain Systems</p>
            <h1 className="mt-2 font-serif text-4xl text-[var(--kr-ink)] sm:text-5xl">
              {editing ? "Edit this activity" : "Pick or create a catalog problem"}
            </h1>
            <p className="mt-3 text-base text-[var(--kr-ink-secondary)]">
              {editing ? terms.editorEditIntro : terms.editorIntro}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <LaunchReturnButton
              mode="save"
              className={`${AE_BTN_SECONDARY} h-9 px-3 text-xs`}
              onSave={async () => {
                if (!token) return true;
                await persistPatch(snapshotForm());
                return true;
              }}
            />
            <HostedAppearanceToggle className="hosted-appearance-toggle shrink-0" inline />
          </div>
        </header>

        <div className={`${AE_CARD} p-0 sm:p-0 lg:p-0`}>
          <ActivityWizardStepper step={step} maxReached={maxReached} onSelect={goToStep} />
        </div>

        {error ? (
          <p className="text-sm text-[var(--kr-warn)]" data-activity-wizard-error="">
            {error}
          </p>
        ) : null}

        <form
          ref={createFormRef}
          method="post"
          action="/api/lti/deep-link"
          className={`${AE_CARD} flex min-w-0 flex-col`}
          data-lti-deep-link-create-problem=""
          onSubmit={onCreateFormSubmit}
          onBlur={(event) => {
            const next = event.relatedTarget;
            if (next instanceof Node && event.currentTarget.contains(next)) return;
            flushSave();
          }}
          onChange={(event) => {
            const target = event.target;
            if (
              target instanceof HTMLSelectElement &&
              target.name === "referenceDurationMinutes"
            ) {
              scheduleSave();
            }
          }}
        >
          <input type="hidden" name="type" value={editing ? "update_protocol" : "create_protocol"} />
          {sourceActivityId ? (
            <input type="hidden" name="activity_id" value={sourceActivityId} />
          ) : null}
          {token ? <input type="hidden" name="draftToken" value={token} /> : null}
          <input type="hidden" name="conversationLanguage" value={language} />

          <div hidden={step !== 1} data-activity-wizard-panel="1">
            {editing ? null : <p className={AE_LABEL}>Start from an existing activity</p>}
            <div
              className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2"
              data-lti-start-options=""
              hidden={editing}
            >
              <button
                type="button"
                className={`flex min-h-24 flex-col justify-center gap-1 border px-3 py-3 text-left ${
                  catalogOpen
                    ? "border-[var(--kr-ink)] bg-[var(--kr-control-hover)]"
                    : "border-[var(--kr-border)] bg-[var(--kr-control-bg)]"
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
                <span className="text-xs leading-5 text-[var(--kr-ink-muted)]">
                  Ready problems already have a reference, a tree, and a small labelled set. Use
                  View tree on a row to inspect it.
                </span>
              </button>
              <button
                type="button"
                className={`flex min-h-24 flex-col justify-center gap-1 border px-3 py-3 text-left ${
                  reuseOpen
                    ? "border-[var(--kr-ink)] bg-[var(--kr-control-hover)]"
                    : "border-[var(--kr-border)] bg-[var(--kr-control-bg)]"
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
                <span className="text-xs leading-5 text-[var(--kr-ink-muted)]">{terms.reuseHint}</span>
              </button>
            </div>
            {!editing && catalogOpen ? (
              <div className="mt-4" data-lti-public-catalog-list="">
                <div className="mb-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    className={AE_FIELD}
                    value={catalogQuery}
                    onChange={(event) => setCatalogQuery(event.target.value)}
                    placeholder="Search problems"
                    aria-label="Search problems"
                  />
                  <input
                    className={AE_FIELD}
                    value={catalogTag}
                    onChange={(event) => setCatalogTag(event.target.value)}
                    placeholder="Filter by tag"
                    aria-label="Filter by tag"
                  />
                </div>
                {catalogLoading ? (
                  <p className={AE_HINT}>Loading catalog…</p>
                ) : catalogProblems.length === 0 ? (
                  <p className={AE_HINT} data-lti-public-catalog-empty="">
                    No ready catalog problems yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--kr-border)] border border-[var(--kr-border)]">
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
                            <p className="truncate text-xs text-[var(--kr-ink-muted)]">{problem.challenge}</p>
                          ) : null}
                          <p
                            className="text-xs text-[var(--kr-ink-muted)]"
                            data-catalog-problem-version={problem.version ?? "draft"}
                          >
                            {problem.version ? `v${problem.version}` : "draft"}
                            {problem.tags?.length ? ` · ${problem.tags.join(", ")}` : ""}
                          </p>
                        </div>
                        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
                          <button
                            type="button"
                            className={`${AE_BTN_SECONDARY} w-full sm:w-auto`}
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
                            className={`${AE_BTN_SECONDARY} w-full sm:w-auto`}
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
            {!editing && reuseOpen ? (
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
            {viewedProblemId ? (
              <div className="mt-4">
                <UncertaintyTreePanel problemId={viewedProblemId} handoffToken={resolvedHandoff} />
              </div>
            ) : null}

            <p className={`${AE_LABEL} mt-6`}>{editing ? "Activity" : "Create a new activity"}</p>
            <h2 className="mt-2 font-serif text-xl text-[var(--kr-ink)]">The task</h2>
            <p className={AE_HINT}>Text only; voice, camera and file uploads stay off.</p>
            <label className="mt-4 block">
              <span className={AE_LABEL}>Activity title</span>
              <input
                className={AE_FIELD}
                name="name"
                required={step === 1}
                maxLength={200}
                value={fields.name}
                onChange={(event) => updateAuthorField("name", event.target.value)}
                placeholder="Medical test Bayes"
                data-activity-editor-field="name"
              />
            </label>
            <label className="mt-4 block">
              <span className={AE_LABEL}>{terms.whatUsersSolve}</span>
              <textarea
                className={`${AE_FIELD} min-h-32 resize-y`}
                name="problem"
                required={problemRequired && step === 1}
                maxLength={8000}
                value={fields.problem}
                onChange={(event) => updateAuthorField("problem", event.target.value)}
                placeholder="A test is 99% accurate. Prevalence is 0.5%. What is P(disease | positive)?"
                data-activity-editor-field="problem"
              />
            </label>
            <div className="mt-4">
              <span className={AE_LABEL}>Tags</span>
              <TagChips
                tags={draft.tags}
                suggestions={availableTags}
                onChange={(tags) => {
                  setDraft((current) => ({ ...current, tags }));
                  void persistPatch({ ...snapshotForm(), tags }).catch(() => setSaveState("error"));
                }}
              />
            </div>
            {draft.embeddingsProblemId ? (
              <p className={`${AE_HINT} mt-3`} data-activity-problem-version="">
                {draft.publishedVersion
                  ? `Published version ${draft.publishedVersion}`
                  : "Draft (not published yet)"}
                {draft.draftDiffers ? " · unpublished edits" : ""}
                {draft.versions.length
                  ? ` · versions ${draft.versions.map((row) => row.version).join(", ")}`
                  : ""}
              </p>
            ) : null}
            <label className="mt-4 block">
              <span className={AE_LABEL}>{terms.instructionsForUsers}</span>
              <textarea
                className={`${AE_FIELD} min-h-20 resize-y`}
                name="note"
                maxLength={500}
                value={fields.note}
                onChange={(event) => updateAuthorField("note", event.target.value)}
                placeholder="Work on the canvas. Write the steps you take."
                data-activity-editor-field="note"
              />
            </label>
            <section className="mt-6 space-y-3" data-activity-exercise-time="">
              <p className={AE_LABEL}>Time limit</p>
              <h2 className="font-serif text-xl text-[var(--kr-ink)]">{terms.exerciseTimeLimit}</h2>
              <p className={AE_HINT}>{terms.exerciseTimeLimitHint}</p>
              <label className="block">
                <span className="sr-only">{terms.exerciseTimeLimit}</span>
                <select
                  className={AE_FIELD}
                  name="durationMinutes"
                  value={fields.durationMinutes || "15"}
                  required={step === 1}
                  onChange={(event) => updateAuthorField("durationMinutes", event.target.value)}
                >
                  {FLOW_COUNTDOWN_MINUTES.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutes
                    </option>
                  ))}
                </select>
              </label>
            </section>
          </div>

          <div hidden={step !== 2} data-activity-wizard-panel="2">
            <p className={AE_LABEL}>Canvas setup</p>
            <h2 className="mt-2 font-serif text-xl text-[var(--kr-ink)]">Canvas, tools & language</h2>
            <p className={AE_HINT}>
              Optional. Defaults keep the canvas as-is, with English and no extra tools.
            </p>
            <div className="mt-4" data-activity-prepare-canvas="">
              <p className="text-sm">Starting board (optional)</p>
              <p className={AE_HINT}>{terms.prepareCanvasHint}</p>
              <div className="mt-3">
                <CanvasStatusCard
                  kind="board"
                  work={draft.board}
                  href={boardHref}
                  blocked={blocked.board}
                  onOpen={() => void openWork("board")}
                  onRedo={() => void openWork("board", true)}
                  onRemove={() => void removeWork("board")}
                />
              </div>
            </div>
            <div className="mt-8">
              <ActivityLanguageSelect
                value={language}
                onChange={(locale) => {
                  setLanguage(locale);
                  languageRef.current = locale;
                  setFields((current) => {
                    const next = { ...current, conversationLanguage: locale };
                    fieldsRef.current = next;
                    return next;
                  });
                  void persistPatch({ ...snapshotForm(), conversationLanguage: locale }).catch(
                    () => setSaveState("error"),
                  );
                }}
              />
            </div>
            <div className="mt-8">
              <LtiCommandsAuthoring
                getTitle={() => fieldsRef.current.name}
                getProblem={() => fieldsRef.current.problem}
                initialJson={initialCommandsJson || draft.commands}
                onJsonChange={(json) => {
                  setFields((current) => {
                    const next = { ...current, commands: json };
                    fieldsRef.current = next;
                    return next;
                  });
                  scheduleSave();
                }}
              />
            </div>
          </div>

          <div hidden={step !== 3} data-activity-wizard-panel="3">
            <div className="pb-4">
              <LtiActivityComparison
                referenceWork={draft.reference}
                referenceHref={referenceHref}
                referenceBlocked={blocked.reference}
                onOpenReference={() => void openWork("reference")}
                onRedoReference={() => void openWork("reference", true)}
                onRemoveReference={() => void removeWork("reference")}
              />
            </div>
            <section
              className="mt-2 border border-[var(--kr-border)] bg-[var(--kr-surface-subtle)] p-4"
              data-activity-wizard-summary=""
            >
              <p className={AE_LABEL}>Summary</p>
              {draft.embeddingsProblemId ? (
                <p className={`${AE_HINT} mt-2`} data-activity-problem-version-summary="">
                  {draft.publishedVersion
                    ? `Published version ${draft.publishedVersion}`
                    : "Draft (not published yet)"}
                  {draft.draftDiffers ? " · unpublished edits" : ""}
                </p>
              ) : null}
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input type="checkbox" name="correction" value="1" />
                Title or typo correction (reuse the same references)
              </label>
              <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <dt className={AE_LABEL}>Title</dt>
                  <dd className="mt-1 text-sm">{current.name || "Untitled"}</dd>
                </div>
                <div>
                  <dt className={AE_LABEL}>Time limit</dt>
                  <dd className="mt-1 text-sm">{activityEditorTimeLimitLabel(current.durationMinutes)}</dd>
                </div>
                <div>
                  <dt className={AE_LABEL}>Language</dt>
                  <dd className="mt-1 text-sm">{activityEditorLanguageLabel(language)}</dd>
                </div>
                <div>
                  <dt className={AE_LABEL}>Tools</dt>
                  <dd className="mt-1 text-sm">{summaryTools}</dd>
                </div>
              </dl>
            </section>
          </div>

          <div
            className="sticky bottom-0 z-10 mt-8 -mb-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--kr-border)] bg-[var(--kr-surface)] py-3"
            data-lti-deep-link-publish=""
            data-activity-wizard-footer=""
          >
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={AE_BTN_SECONDARY}
                disabled={step === 1}
                data-activity-wizard-back=""
                onClick={() => goToStep(activityEditorWizardStep(step - 1))}
              >
                Back
              </button>
              <p
                className="text-xs text-[var(--kr-ink-muted)]"
                data-activity-editor-save={saveState}
                aria-live="polite"
              >
                {authorSaveLabel(saveState)}
              </p>
            </div>
            <button
              type="button"
              className={AE_BTN}
              hidden={step === ACTIVITY_EDITOR_WIZARD_STEPS.length}
              data-activity-wizard-next=""
              onClick={() => goToStep(activityEditorWizardStep(step + 1))}
            >
              Next
            </button>
            <button
              type="submit"
              className={AE_BTN}
              hidden={step !== ACTIVITY_EDITOR_WIZARD_STEPS.length}
              disabled={busy}
              data-activity-wizard-create=""
            >
              {busy ? (editing ? "Saving…" : "Adding…") : editing ? terms.saveActivity : terms.addActivity}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
