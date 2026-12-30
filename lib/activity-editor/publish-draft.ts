import {
  activityEditorSourceActivityId,
  canvasWorkIsReady,
} from "@/lib/activity-editor/draft";
import { getActivityEditorDraftByRaw, updateActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import { activityEditorReadyPath } from "@/lib/activity-editor/paths";
import { activityPublishedFromDraft } from "@/lib/activity-editor/published";
import { sessionCanAuthorActivities } from "@/lib/activity-editor/author-session";
import { audienceFromSession } from "@/lib/audience/session";
import { resolveDeepLinkSelection } from "@/lib/lti/deep-link-select";
import type { LtiLaunchSession } from "@/lib/lti/session";

export async function publishActivityEditorDraft(input: {
  token: string;
  session: LtiLaunchSession | null;
  body?: Record<string, string>;
}): Promise<
  | {
      ok: true;
      summaryUrl: string;
      item: { id: string; name: string; publicToken: string; text?: string; type: "protocol" };
    }
  | { ok: false; status: number; message: string }
> {
  if (!sessionCanAuthorActivities(input.session)) {
    return {
      ok: false,
      status: 401,
      message: "A signed author launch or an instructor launch is required to save",
    };
  }
  const token = String(input.token || "").trim();
  const record = await getActivityEditorDraftByRaw(token);
  if (!record) return { ok: false, status: 404, message: "Editor draft not found" };
  const org = String(input.session!.organizationId || "").trim();
  const draftOrg = String(record.organizationId || record.payload.organizationId || "").trim();
  if (draftOrg && draftOrg !== org) {
    return { ok: false, status: 403, message: "This draft belongs to another organization" };
  }
  const activityId = activityEditorSourceActivityId(record.payload);
  const selected = await resolveDeepLinkSelection(
    {
      ...(input.body || {}),
      type: activityId ? "update_protocol" : "create_protocol",
      activity_id: activityId,
      draftToken: token,
    },
    org,
    audienceFromSession(input.session),
  );
  if (!selected.ok) return { ok: false, status: selected.status, message: selected.message };
  if (selected.item.type !== "protocol") {
    return { ok: false, status: 400, message: "Could not save the activity" };
  }
  const published = activityPublishedFromDraft({
    activityId: selected.item.id,
    publicToken: selected.item.publicToken,
    name: selected.item.name || record.payload.name,
    problem: selected.item.text || record.payload.problem,
    durationMinutes: record.payload.durationMinutes,
    conversationLanguage: record.payload.conversationLanguage,
    commands: record.payload.commands,
    referenceReady: canvasWorkIsReady(record.payload.reference),
  });
  const saved = await updateActivityEditorDraft({
    token,
    patch: {
      published,
      sourceActivityId: selected.item.id,
    },
  });
  if (!saved?.payload.published) {
    return { ok: false, status: 500, message: "Could not save the activity summary" };
  }
  return {
    ok: true,
    summaryUrl: activityEditorReadyPath(token),
    item: selected.item,
  };
}
