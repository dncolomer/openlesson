import {
  agsLineItemsUrl,
  agsResourceLineItemUrl,
  agsScoresForUnsys,
  agsScoresUrl,
  buildAgsActivityScore,
  buildPathAlignmentLineItem,
  lineItemByTag,
} from "@/lib/lti/ags";
import { LTI_AGS_TAG_AVERAGE, LTI_AGS_TAG_LATEST, LTI_AGS_TAG_PATH } from "@/lib/lti/unsys-score";
import {
  LTI_AGS_SCOPE_LINEITEM,
  LTI_AGS_SCOPE_SCORE,
} from "@/lib/lti/claims";
import { requestLtiPlatformToken } from "@/lib/lti/platform-token";
import type { LtiLaunchSession } from "@/lib/lti/session";
import type { LtiUnsysScoreSet } from "@/lib/lti/unsys-score";

async function jsonFetch(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`AGS ${response.status}`);
  }
  return payload;
}

export async function postLtiUnsysGrades(input: {
  session: LtiLaunchSession;
  flowName: string;
  scores: LtiUnsysScoreSet;
}): Promise<void> {
  const resourceLineItem = agsResourceLineItemUrl(input.session.ags);
  const lineitems = agsLineItemsUrl(input.session.ags);
  if (!resourceLineItem && !lineitems) return;
  const access = await requestLtiPlatformToken({
    platformId: input.session.platformId,
    scopes: input.session.ags?.scope?.length
      ? input.session.ags.scope
      : resourceLineItem
        ? [LTI_AGS_SCOPE_SCORE]
        : [LTI_AGS_SCOPE_LINEITEM, LTI_AGS_SCOPE_SCORE],
  });
  if (!access) return;
  if (resourceLineItem) {
    await fetch(agsScoresUrl(resourceLineItem), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${access}`,
        "Content-Type": "application/vnd.ims.lis.v1.score+json",
      },
      body: JSON.stringify(
        buildAgsActivityScore({
          userId: input.session.sub,
          scores: input.scores,
        }),
      ),
    }).catch(() => undefined);
    return;
  }
  const headers = {
    Authorization: `Bearer ${access}`,
    "Content-Type": "application/vnd.ims.lis.v2.lineitem+json",
    Accept: "application/vnd.ims.lis.v2.lineitemcontainer+json",
  };
  // The container media type is required on GET: platforms such as Moodle answer 400 to `Accept: */*`.
  const listed = await jsonFetch(lineitems, {
    headers: {
      Authorization: `Bearer ${access}`,
      Accept: "application/vnd.ims.lis.v2.lineitemcontainer+json",
    },
  });
  const existing = Array.isArray(listed)
    ? listed
    : Array.isArray((listed as { lineItems?: unknown }).lineItems)
      ? ((listed as { lineItems: unknown[] }).lineItems)
      : [];
  const listedItems = existing as { id?: string; tag?: string; scoreMaximum?: number }[];
  const legacy = [LTI_AGS_TAG_LATEST, LTI_AGS_TAG_AVERAGE]
    .map((tag) => lineItemByTag(listedItems, tag))
    .filter((item): item is { id?: string; tag?: string } => Boolean(item?.id));
  if (legacy.length) {
    const scores = agsScoresForUnsys({
      userId: input.session.sub,
      scores: input.scores,
    });
    for (const score of scores) {
      const line = legacy.find((item) => item.tag === score.tag);
      if (!line?.id) continue;
      await fetch(agsScoresUrl(String(line.id)), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${access}`,
          "Content-Type": "application/vnd.ims.lis.v1.score+json",
        },
        body: JSON.stringify(score.body),
      }).catch(() => undefined);
    }
    return;
  }
  let pathItem = lineItemByTag(listedItems, LTI_AGS_TAG_PATH);
  if (!pathItem?.id) {
    const created = (await jsonFetch(lineitems, {
      method: "POST",
      headers,
      body: JSON.stringify(
        buildPathAlignmentLineItem({
          flowName: input.flowName,
          resourceId: input.session.flowToken,
          resourceLinkId: input.session.resourceLinkId,
        }),
      ),
    })) as { id?: string };
    pathItem = created?.id ? { id: created.id, tag: LTI_AGS_TAG_PATH } : null;
  }
  if (!pathItem?.id) return;
  await fetch(agsScoresUrl(String(pathItem.id)), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${access}`,
      "Content-Type": "application/vnd.ims.lis.v1.score+json",
    },
    body: JSON.stringify(
      buildAgsActivityScore({
        userId: input.session.sub,
        scores: input.scores,
      }),
    ),
  }).catch(() => undefined);
}
