import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { ActivityCreatedSummary } from "@/components/activity-editor/activity-created-summary";
import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { AudienceProvider } from "@/components/audience/audience-provider";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { sessionCanAuthorActivities } from "@/lib/activity-editor/author-session";
import {
  emptyActivityEditorDraft,
  parseActivityEditorDraftPayload,
} from "@/lib/activity-editor/draft";
import {
  getActivityEditorDraftByRaw,
  resetActivityEditorDraftStore,
} from "@/lib/activity-editor/draft-store";
import { activityEditorPayloadFromProtocol } from "@/lib/activity-editor/from-protocol";
import { activityRevisionFromStoredRaw, parseActivityRevision } from "@/lib/activity-editor/revision";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import { resetDeepLinkHandoffs } from "@/lib/lti/handoff-store";
import { createLtiAuthoredProtocol, updateLtiAuthoredProtocol } from "@/lib/lti/deep-link-author";
import { presentAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import {
  applyVerificationCommand,
  emptyVerificationState,
} from "@/lib/protocols/verification-flow";
import { resetVerificationFlowRepository } from "@/lib/protocols/verification-flow-repository";
import { createSignedLaunch } from "@/lib/signed-launch/create";
import { consumeSignedLaunch } from "@/lib/signed-launch/consume";
import { resetSignedLaunchConsumeStore } from "@/lib/signed-launch/consume-store";
import type { LtiLaunchSession } from "@/lib/lti/session";
import { convertToExcalidrawElements } from "@/lib/work-canvas/work-canvas";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function draftTokenFromAuthorPath(path: string): string {
  const match = /\/author\/([^/?#]+)/.exec(path);
  if (!match?.[1]) throw new Error(`no draft in ${path}`);
  return decodeURIComponent(match[1]);
}

function authorSession(overrides: Partial<LtiLaunchSession> = {}): LtiLaunchSession {
  return {
    launchId: "launch-1",
    platformId: "signed",
    organizationId: "org-1",
    issuer: "https://signed.uncertain.systems/org-1",
    clientId: "org-1",
    sub: "author-1",
    identity: "lti:https://signed.uncertain.systems/org-1:author-1",
    displayName: "Ada",
    email: "",
    instructor: true,
    contextId: "job-1",
    deploymentId: "signed",
    resourceLinkId: "act-1",
    signedLaunch: {
      role: "author",
      externalUserId: "author-1",
      externalContextId: "job-1",
      returnUrl: "https://recruit.example/return",
      webhookUrl: "",
      webhookSecret: "",
      activityId: "act-1",
    },
    ...overrides,
  };
}

describe("hosted authoring edit", () => {
  beforeEach(() => {
    resetVerificationFlowRepository();
    resetActivityEditorDraftStore("memory");
    resetSignedLaunchConsumeStore();
    resetDeepLinkHandoffs();
  });

  it("seeds a draft from an existing protocol, including the starting board", () => {
    const [element] = convertToExcalidrawElements(
      [{ type: "text", id: "open-1", x: 10, y: 10, width: 120, height: 40, text: "2 + 2" }],
      { regenerateIds: false },
    );
    const protocol = presentAgentProtocol({
      id: "282facbd-76ed-40e0-b59f-ed8c0cfb2905",
      name: "Addition",
      topic: "What is 2+2 and 4+6 and 37 + 137 and 1002 + 4242?",
      questions: [],
      durationMinutes: 15,
      actionCatalog: 4,
      openingCanvasScene: { elements: [element], appState: {}, files: {} },
      publicToken: "pub-add",
      ownerUserId: "owner-1",
      organizationId: "org-1",
      createdAt: "2026-12-30T00:00:00.000Z",
      updatedAt: "2026-12-30T00:00:00.000Z",
      contentRevision: 3,
    });
    const payload = parseActivityEditorDraftPayload(
      activityEditorPayloadFromProtocol({ protocol, referenceReady: true }),
    );
    expect(payload.name).toBe("Addition");
    expect(payload.problem).toContain("2+2");
    expect(payload.sourceActivityId).toBe(protocol.id);
    expect(payload.published?.activityId).toBe(protocol.id);
    expect(payload.board.status).toBe("saved");
    expect(payload.board.itemCount).toBeGreaterThan(0);
    expect(payload.reference.status).toBe("saved");
    expect(payload.contentRevision).toBe(3);
  });

  it("consumes an author launch with activity_id into a filled editor draft", async () => {
    const created = await createLtiAuthoredProtocol({
      ownerUserId: "owner-1",
      organizationId: "org-1",
      title: "Addition",
      problem: "What is 2+2 and 4+6 and 37 + 137 and 1002 + 4242?",
      durationMinutes: 15,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const minted = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {
        role: "author",
        external_user_id: "author-1",
        external_context_id: "job-1",
        activity_id: created.flow.id,
        return_url: "https://recruit.example/activities",
      },
    });
    expect(minted.ok).toBe(true);
    if (!minted.ok) return;
    expect(minted.launch.activity_id).toBe(created.flow.id);
    const token = minted.launch.launch_url.split("/launch/")[1] || "";
    const consumed = await consumeSignedLaunch({ token });
    expect(consumed.ok).toBe(true);
    if (!consumed.ok) return;
    const draftToken = draftTokenFromAuthorPath(consumed.redirectPath);
    const record = await getActivityEditorDraftByRaw(draftToken);
    expect(record?.payload.name).toBe("Addition");
    expect(record?.payload.problem).toContain("2+2");
    expect(record?.payload.sourceActivityId).toBe(created.flow.id);
    expect(record?.payload.published?.activityId).toBe(created.flow.id);
    expect(record?.payload.durationMinutes).toBe("15");
  });

  it("updates the same activity instead of creating another", async () => {
    const created = await createLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-1",
      title: "Addition",
      problem: "What is 2+2?",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.flow.contentRevision).toBe(1);
    const updated = await updateLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-1",
      activityId: created.flow.id,
      title: "Addition",
      problem: "What is 2+2 and 4+6?",
      durationMinutes: 20,
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.flow.id).toBe(created.flow.id);
    expect(updated.flow.publicToken).toBe(created.flow.publicToken);
    expect(updated.flow.topic).toContain("4+6");
    expect(updated.flow.durationMinutes).toBe(20);
    expect(updated.flow.contentRevision).toBe(2);
  });

  it("refuses to update an activity from another organization", async () => {
    const created = await createLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-1",
      title: "Addition",
      problem: "What is 2+2?",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const updated = await updateLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-other",
      activityId: created.flow.id,
      title: "Hijack",
      problem: "No",
    });
    expect(updated.ok).toBe(false);
  });

  it("bumps content_revision only when the author save asks for it", () => {
    const created = applyVerificationCommand(emptyVerificationState(), {
      type: "create",
      ownerUserId: "user-1",
      topic: "Limits",
      publicToken: "rev-token",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    expect(created.flow.contentRevision).toBe(1);
    const quiet = applyVerificationCommand(created.state, {
      type: "update",
      ownerUserId: "user-1",
      flowId: created.flow.id,
      embeddingsProblemId: "rprob_x",
    });
    expect(quiet.ok).toBe(true);
    expect(quiet.ok && quiet.flow?.contentRevision).toBe(1);
    const authorSave = applyVerificationCommand(quiet.ok ? quiet.state : created.state, {
      type: "update",
      ownerUserId: "user-1",
      flowId: created.flow.id,
      bumpContentRevision: true,
      topic: "Limits revised",
    });
    expect(authorSave.ok).toBe(true);
    expect(authorSave.ok && authorSave.flow?.contentRevision).toBe(2);
    expect(authorSave.ok && authorSave.flow?.topic).toBe("Limits revised");
  });

  it("reads activity_revision from stored run raw and defaults older rows to 1", () => {
    expect(parseActivityRevision(4)).toBe(4);
    expect(activityRevisionFromStoredRaw({ activity_revision: 2 })).toBe(2);
    expect(activityRevisionFromStoredRaw({ flowKind: "verify" })).toBe(1);
  });

  it("lets signed authors and LMS instructors edit, not reviewers", () => {
    expect(sessionCanAuthorActivities(authorSession())).toBe(true);
    expect(
      sessionCanAuthorActivities(
        authorSession({
          signedLaunch: {
            role: "reviewer",
            externalUserId: "rev-1",
            externalContextId: "job-1",
            returnUrl: "",
            webhookUrl: "",
            webhookSecret: "",
            activityId: "act-1",
          },
        }),
      ),
    ).toBe(false);
    expect(
      sessionCanAuthorActivities({
        ...authorSession(),
        signedLaunch: undefined,
        instructor: true,
        source: "lti",
      }),
    ).toBe(true);
    expect(sessionCanAuthorActivities(null)).toBe(false);
  });

  it("renders Edit on the thank-you page and in the editor for an existing activity", () => {
    const html = renderToStaticMarkup(
      createElement(
        AudienceProvider,
        { audience: "signed" },
        createElement(ActivityCreatedSummary, {
          summary: {
            activityId: "act-1",
            publicToken: "pub-1",
            name: "Addition",
            problem: "What is 2+2?",
            durationMinutes: "15",
            conversationLanguage: "en",
            tools: [],
            referenceReady: false,
          },
          origin: "https://uncertain.systems",
          audience: "signed",
          draftToken: "draft-1",
        }),
      ) as ReactElement,
    );
    expect(html).toContain("data-activity-created-edit");
    expect(html).toContain("Edit activity");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("\u2014");

    const editor = renderToStaticMarkup(
      createElement(ActivityEditor, {
        draftToken: "draft-1",
        initialDraft: emptyActivityEditorDraft({
          name: "Addition",
          problem: "What is 2+2?",
          sourceActivityId: "act-1",
          published: {
            activityId: "act-1",
            publicToken: "pub-1",
            name: "Addition",
            problem: "What is 2+2?",
            durationMinutes: "15",
            conversationLanguage: "en",
            tools: [],
            referenceReady: false,
          },
        }),
      }),
    );
    expect(editor).toContain("data-activity-editor-editing");
    expect(editor).toContain("Edit this activity");
    expect(editor).toContain("Save changes");
    expect(editor).toContain('name="activity_id"');
    expect(editor).toContain("update_protocol");
    expect(editor).not.toContain("Start from an existing activity");
  });

  it("offers Edit activity on the class view when the session can author", () => {
    const html = renderToStaticMarkup(
      createElement(
        AudienceProvider,
        { audience: "lti" },
        createElement(LtiActivityResultsView, {
          model: {
            ...sampleLtiActivityResults(),
            canEdit: true,
            activityId: "flow-1",
          },
        }),
      ),
    );
    expect(html).toContain("data-hosted-results-edit");
    expect(html).toContain("Edit activity");
  });
});
