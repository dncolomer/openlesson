---
name: non-lti-integration
description: Integrate Uncertain Systems screens into a homegrown product with org API keys, one-time signed launch URLs, return redirects, and signed webhooks. No LTI 1.3 required.
---

# Uncertain Systems signed-link integration

Use this guide when a product that is **not** an LTI 1.3 platform (for example a recruitment or assessment system) needs the same Uncertain Systems author, user, and reviewer screens that course platforms already open through LTI.

Uncertain Systems hosts the screens. Your system creates a short-lived launch URL with an organization API key, sends the person there (full page or iframe), and receives the activity id and result on `return_url` and/or a signed webhook.

This is the same product surface as LTI 1.3. Do not build a parallel editor or canvas.

**Base URL:** `https://uncertain.systems` (or your Uncertain Systems origin)  
**Auth:** `Authorization: Bearer <api_key>`  
**Placeholder key only:** `sk_test_your_org_key_here`

`organization_id` is required on every call (body, query, or header `X-Organization-Id`).

---

## What Uncertain Systems provides

- An **activity editor** where an author defines work, reuses an existing activity, prepares a starting board, and can record a reference attempt. Board preparation and reference recording open in separate tabs; the editor shows status for those tabs.
- A **canvas** where a user does the work.
- A **group overview** where a reviewer sees group-level readings (Reference Proximity, Mental Model Maturity, AI use, and Skills Model), plus the same plain-language feedback text sent on completion.

On signed launches the screens use this **neutral wording** (author, user, reviewer; Overview / Group overview). LTI launches keep university wording (student, course, instructor) and the same group view labels.

Results are **path alignment** (how close the work is to the typical path, 0–100, higher is closer) and **feedback text**. They are not a gradebook column unless you map them that way.

---

## Screens (LTI today, signed launch reuse)

| Screen | Route | Purpose | Who sees it | LTI context it depends on | Reuse outside LTI |
| --- | --- | --- | --- | --- | --- |
| Create an activity pop-up | `/lti/deep-link` | LMS iframe intro; open the editor | Author (instructor / admin) | Platform, Deep Linking settings, instructor roles | Signed author launch skips this LMS chrome and opens the editor directly |
| Activity editor | `/author/{draft}` | Define, reuse, prepare a board, record a reference (tabs), tools, preview | Author | Draft token; LTI stores a Deep Linking handoff on that draft | Signed `author` launch mounts this page. `/editor/{draft}` still opens it |
| LTI editor bounce | `/lti/deep-link/editor` | Redirects into `/author/{draft}` | Author | `handoff` query from the LMS iframe | Same editor; not used by signed launch |
| User canvas | `/a/{public_token}?lti=1` | Do the activity | User (API role `user`; `candidate` still accepted) | Resource link, protocol token, identity; Assignment and Grade Services (AGS) if the LMS posts results | Signed `user` launch. `/v/{public_token}` still opens it |
| Group overview | `/results/{public_token}` | Class-level readings (Reference Proximity, Mental Model Maturity, AI use, Skills Model) and the people on that activity | Reviewer | Signed reviewer session | Signed `reviewer` launch. LTI instructors use `/lti/results/{public_token}` |
| One person | `/results/{public_token}/people/{external_user_id}` | All runs for that person, with stored Reference Proximity, Mental Model Maturity, Skills, and AI use | Reviewer | Signed reviewer session | LTI instructors use `/lti/results/{public_token}/people/{external_user_id}` |
| Presentation hub | `/demo` | Canvas launch, visual class results, Moodle walkthrough | Anyone | None | Prospect walkthrough only |
| Submission Review landing | `/lti/launch` → class overview | LMS Grade / submission-review entry | Reviewer | `LtiSubmissionReviewRequest` | Reviewer role is the non-LTI equivalent |
| LTI login | `/lti/login` | OIDC login initiation | LMS | LTI 1.3 platform registration | LTI only |
| LTI launch | `/lti/launch` | Verify the LMS `id_token`, set session cookie | All LTI roles | Platform, context, resource link, roles, AGS, NRPS | LTI only; non-LTI uses `GET /launch/{token}` |
| Tool JWKS | `/lti/jwks` | Public signing keys | LMS | LTI 1.3 | LTI only |

Public protocol tokens (`/v/{token}` without a launch cookie) still work for unauthenticated preview. Signed launch binds **your** user id and context.

---

## Auth (API keys)

Organization API keys (`sk_…`) are the same keys used for `/api/v3/protocols`.

```http
Authorization: Bearer sk_test_your_org_key_here
Content-Type: application/json
X-Organization-Id: 11111111-1111-4111-8111-111111111111
```

| Key type | Prefix | Created via |
| --- | --- | --- |
| Organization member | `sk_` | Operator provision, or `POST /api/v3/pow/keys` |

A key bound to one organization cannot mint launches for another. Creating a launch needs `protocols:write`. Pulling a result needs `protocols:read`.

---

## Launch API

`POST /api/v3/launches`

Creates a **single-use, short-lived** URL. The URL contains only the one-time token (no API key, no webhook secret).

### Body

| Field | Required | Notes |
| --- | --- | --- |
| `organization_id` | Yes (or query / `X-Organization-Id`) | Target org |
| `role` | Yes | `author` \| `user` \| `reviewer`. `candidate` is an alias of `user`. The minted launch reports `user`. |
| `external_user_id` | Yes | Stable id in **your** system |
| `display_name` | No | Shown on reviewer surfaces |
| `external_context_id` | Yes | Job, assessment, or course-section id in **your** system (stands in for the LTI context) |
| `activity_id` | User and reviewer: yes. Author: optional | Existing Uncertain Systems activity (protocol) id. On an **author** launch this **reopens that activity** in the editor (title, what users solve, instructions, time, tools, starting board, reference status). Saving updates the same id. Omit it to create a new activity. |
| `return_url` | Author and user: yes. Reviewer: optional | Public `https` URL in production. Local development also accepts `http`. `javascript:` and other non-http(s) schemes are rejected. If the organization has `organization_frame_ancestors` origins, the URL origin must match one of them. |
| `return_label` | No | Short button label, for example `PROVEN`. Shown as **Back to {label}**. Omit for a button that says **Back**. |
| `webhook_url` | No | Public `https` URL; private/link-local hosts are rejected |
| `expires_in` | No | Seconds. Minimum `60`, default `900`, max `3600`. A smaller value is an error |

### Response `201`

```json
{
  "launch": {
    "launch_url": "https://uncertain.systems/launch/…",
    "expires_at": "2026-12-14T18:15:00.000Z",
    "role": "author",
    "activity_id": null,
    "webhook_secret": null
  }
}
```

`webhook_secret` is present only when you sent `webhook_url`. Store it. It is not in the launch URL.

### curl

```bash
curl -sS -X POST https://uncertain.systems/api/v3/launches \
  -H "Authorization: Bearer sk_test_your_org_key_here" \
  -H "Content-Type: application/json" \
  -H "X-Organization-Id: 11111111-1111-4111-8111-111111111111" \
  -d '{
    "role": "author",
    "external_user_id": "recruiter_21",
    "display_name": "Alex Recruiter",
    "external_context_id": "job_88",
    "return_url": "https://app.example.com/jobs/88/activities",
    "return_label": "Example",
    "webhook_url": "https://app.example.com/hooks/uncertain-systems"
  }'
```

### TypeScript

```ts
type LaunchRole = "author" | "user" | "reviewer";
// `candidate` is an alias of `user`.

async function createLaunch(input: {
  apiKey: string;
  organizationId: string;
  role: LaunchRole;
  externalUserId: string;
  displayName?: string;
  externalContextId: string;
  activityId?: string;
  returnUrl?: string;
  returnLabel?: string;
  webhookUrl?: string;
}) {
  const response = await fetch("https://uncertain.systems/api/v3/launches", {
    method: "POST",
    headers: {
      authorization: `Bearer ${input.apiKey}`,
      "content-type": "application/json",
      "x-organization-id": input.organizationId,
    },
    body: JSON.stringify({
      role: input.role,
      external_user_id: input.externalUserId,
      display_name: input.displayName,
      external_context_id: input.externalContextId,
      activity_id: input.activityId,
      return_url: input.returnUrl,
      return_label: input.returnLabel,
      webhook_url: input.webhookUrl,
    }),
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as {
    launch: {
      launch_url: string;
      expires_at: string;
      role: LaunchRole;
      activity_id: string | null;
      webhook_secret: string | null;
    };
  };
}
```

Send the person to `launch.launch_url` (redirect or iframe `src`). Opening the URL **consumes** the token and sets a first-party session cookie (`SameSite=None; Secure`) so the existing LTI screens can run inside an iframe.

---

## Roles

### Author

Opens the **same activity editor** as LTI. The author can define a new activity, reuse one, prepare a starting board, and record a reference in separate tabs.

To **edit** an activity you already stored, send that `activity_id` on the author launch. Consume opens `/author/{draft}` with `GET /api/editor/{draft}` filled from that activity (not a blank draft). Save keeps the same `activity_id`. If `activity_id` is missing from the organization, consume is HTTP 404.

The hosted Thank You page has **Edit activity** (same draft, same org cookie). Group overview has the same control for authors.

On save, Uncertain Systems keeps the summary page. **Back** opens `return_url` with:

- `activity_id`
- `version` (published catalog version; omitted when unpublished)
- `public_token` (canvas token)
- `external_context_id`
- `external_user_id`

If you set `webhook_url`, you also receive `activity.saved`. You can store `activity_id` and `version` from the Back URL without the webhook.

Store `activity_id`. User and reviewer launches need it. Author launches that omit it create a new activity.

### Edits after people have run the activity

Authors may change task text, time, tools, starting board, and reference after users have completed runs. Uncertain Systems does not freeze the activity.

Each save raises `content_revision` on the activity (starts at 1). Each run stores `activity_revision` (the revision in force when that person completed). `GET /api/v3/launches/results` returns `activity_revision` on `result` and on each item in `runs`. Older runs stay comparable to the revision they used; newer runs use the current text and board.

A missing `activity_revision` on an older row is treated as revision 1.

### User

Opens the **same canvas**. Identity is your `external_user_id` (no extra identify step). On completion, the browser goes to `return_url`, and Uncertain Systems posts `activity.completed` when `webhook_url` was set. Send API `role` as `user`. `candidate` is only an alias of `user`.

### Reviewer

Opens the **same overview** for that activity (labelled Group overview on signed launches). Optional `return_url` is not required. People are grouped by your `external_context_id` the same way LTI groups by context, via the bound identity.

---

## Back button

When `return_url` is on the launch, the editor, canvas, and group overview show a **Back** control for the whole session (the launch cookie, not the first page query string). With `return_label` the control reads **Back to {label}**.

- The button opens `return_url` in the top window when the screens are framed, and in the current tab otherwise.
- After author publish, that URL includes `activity_id` and `version` query parameters.
- It does not complete the activity and does not send `activity.completed`.
- The editor saves the draft first when it can. The canvas asks for confirmation if the person is still working.

If `return_url` is omitted (reviewer launches may omit it), the button is hidden.

## return_url and webhooks

### Author redirect query

```
https://app.example.com/jobs/88/activities?activity_id=…&version=1&public_token=…&external_context_id=job_88&external_user_id=recruiter_21
```

### Webhook headers

```
Content-Type: application/json
X-Uncertain-Systems-Signature: t={unix_seconds},v1={hex_hmac_sha256}
```

Sign the string `{t}.{raw_json_body}` with HMAC-SHA256 and the `webhook_secret` from create. Reject timestamps older than five minutes.

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyUncertainSystemsWebhook(input: {
  secret: string;
  rawBody: string;
  header: string;
  nowMs?: number;
}): boolean {
  const parts = Object.fromEntries(
    input.header.split(",").map((piece) => {
      const [key, value] = piece.split("=");
      return [String(key).trim(), String(value || "").trim()];
    }),
  );
  const t = Number(parts.t);
  const v1 = parts.v1 || "";
  if (!Number.isFinite(t) || !v1) return false;
  const now = Math.floor((input.nowMs ?? Date.now()) / 1000);
  if (Math.abs(now - t) > 300) return false;
  const expected = createHmac("sha256", input.secret)
    .update(`${t}.${input.rawBody}`)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
```

### `activity.saved`

```json
{
  "event": "activity.saved",
  "activity_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  "public_token": "…",
  "external_context_id": "job_88",
  "external_user_id": "recruiter_21"
}
```

### `activity.completed`

```json
{
  "event": "activity.completed",
  "activity_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  "public_token": "…",
  "external_context_id": "job_88",
  "external_user_id": "cand_9",
  "identity": "lti:https://signed.uncertain.systems/org_test_your_org_id_here:cand_9"
}
```

This event is a signal that the work completed successfully. It does not include `path_alignment`, `feedback_text`, or other result content. Pull results from the API.

### Pull API

`GET /api/v3/launches/results?organization_id=…&activity_id=…&external_user_id=…`

Returns every completion for that person on that activity, newest first. `result` is the latest (same shape as before). `runs` lists all of them. HTTP `404` if none yet.

```json
{
  "result": {
    "activity_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    "public_token": "…",
    "external_user_id": "cand_9",
    "identity": "lti:https://signed.uncertain.systems/org_test_your_org_id_here:cand_9",
    "path_alignment": 82.5,
    "feedback_text": "On track. This work sits on the group's typical path.\n…",
    "created_at": "2026-12-14T18:22:01.000Z"
  },
  "runs": [
    {
      "run_id": "44444444-4444-4444-4444-444444444444",
      "embedding_id": "emb_…",
      "activity_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      "public_token": "…",
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/org_test_your_org_id_here:cand_9",
      "origin": "human",
      "path_alignment": 82.5,
      "feedback_text": "On track. This work sits on the group's typical path.\n…",
      "created_at": "2026-12-14T18:22:01.000Z"
    }
  ]
}
```

`path_alignment` is 0–100: **100** is on the typical path. `feedback_text` is the same plain-language summary LTI Assignment and Grade Services would post.

List everyone who completed that activity:

`GET /api/v3/activities/{activity_id}/people?organization_id=…` (same as `GET /api/v3/protocols/{protocol_id}/people`)

Simulated samples stored on that activity, without a knowledge region:

`GET /api/v3/activities/{activity_id}/simulation?organization_id=…` (same as `GET /api/v3/protocols/{protocol_id}/simulation`)

---

## iframe vs redirect

- **Full-page redirect:** send the browser to `launch_url`.
- **iframe:** set `src` to `launch_url`. The session cookie is `SameSite=None; Secure` (same as LTI) so the editor, canvas, and overview work in a framed LMS-style window.

Hosted pages send `Content-Security-Policy: frame-ancestors 'self'` plus registered LTI platform origins and origins listed in `FRAME_ANCESTORS` or `organization_frame_ancestors`. If **your** page also sets a Content-Security-Policy, allow `https://uncertain.systems` (or your origin) as a frame ancestor on the page that embeds the launch.

Third-party cookie blocking can still break framed sessions in some browsers. Prefer a top-level redirect when you can.

---

## Delete a person's data

`DELETE /api/v3/people?organization_id=…&external_user_id=…`

Scope: `launches:write`. Removes that person's Uncertain Systems **app** rows in **this organization only**, across every activity. Identity is your `external_user_id`. Signed launches store it as `lti:https://signed.uncertain.systems/{organizationId}:{external_user_id}`. If this organization also has LTI platforms, LMS launches whose `sub` is the same id are included. Another organization's rows are never touched.

Deleted in the app database: `sessions` (including an in-progress run and the completion stored on `sessions.result`), `proof_of_work`, `session_embeddings` (and cascaded `session_embedding_vectors`, `session_embedding_jobs`, `session_model_embeddings`, `session_reference_distances`), `signed_launch_tokens`, matching `outbound_webhook_events`, and matching `lti_launches`. Activities, organization settings, knowledge-region aggregates, and other people's rows stay.

Not called: the embeddings service.

Unknown `external_user_id` and a second call both return HTTP `200` with zero counts (idempotent). Missing or invalid API key is `401`. A key bound to a different organization is `403`. Missing `external_user_id` is `400`.

```json
{
  "deleted": true,
  "external_user_id": "cand_9",
  "identity": "lti:https://signed.uncertain.systems/11111111-1111-4111-8111-111111111111:cand_9",
  "identities": [
    "lti:https://signed.uncertain.systems/11111111-1111-4111-8111-111111111111:cand_9"
  ],
  "counts": {
    "sessions": 1,
    "proof_of_work": 4,
    "session_embeddings": 1,
    "signed_launch_tokens": 2,
    "outbound_webhook_events": 1,
    "lti_launches": 0
  }
}
```

`POST /api/v3/launches` is unchanged. `GET /api/v3/launches/results` now includes `runs`. `activity.completed` no longer includes result fields.

---

## Errors

| Status | When |
| --- | --- |
| `401` | Missing or invalid API key |
| `403` | Key is for a different organization, or `organization_id` is not allowed |
| `400` `organization_id_required` | No org on the request |
| `400` | Bad `role`, missing `external_user_id` / `external_context_id`, missing `activity_id` for user/reviewer, missing `return_url` for author/user, blocked `webhook_url`, or missing `external_user_id` on delete |
| `404` | `activity_id` is not in the organization, or pull has no completion yet |
| `410` | Launch URL expired or already used |
| `429` | API key rate limit |

Tokens are bound to the organization that minted them. Do not put the API key in the browser.

---

## Minimal recruitment example

1. Recruiter clicks **Add work sample** on job `job_88`.
2. Your backend, with `sk_test_your_org_key_here`, `POST /api/v3/launches` as `author` with `external_context_id=job_88` and `return_url` to that job.
3. Redirect (or iframe) to `launch_url`. The author opens the editor, defines or reuses an activity, can prepare a board and record a reference in other tabs, then saves. To change an existing activity, send its `activity_id` on this author launch.
4. The author sees a summary page. **Back** returns to `return_url` with `activity_id` and `version`. You store those on the job.
5. For each applicant, `POST /api/v3/launches` as `user` with that `activity_id`, their `external_user_id`, and a `return_url` back to your application flow. Optional `webhook_url` receives `activity.completed` as a completion signal. Then pull `GET /api/v3/launches/results` for that person's runs.
6. Hiring manager opens a `reviewer` launch for the same `activity_id` and sees the group overview.

LTI 1.3 is unchanged. Course platforms keep using `/lti/login` and `/lti/launch`.

---

## Delivery

Launch tokens are consumed in `signed_launch_tokens` with a unique `jti`. A second open is HTTP 410. Webhook secrets are random values stored with that row. They are not derived from the cookie signing key.

`activity.saved` and `activity.completed` are stored in `outbound_webhook_events`, signed, and retried. The `Idempotency-Key` header is the embedding id for a completion, or the handoff id for a save. Non-2xx is a failure. `GET /api/v3/launches/results` remains the pull if a POST does not land.

New launches open `/author/{draft}`, `/a/{public_token}`, and `/results/{public_token}`. `/editor/{draft}` and `/v/{public_token}` keep working. LTI instructors open `/lti/results/{public_token}`. One person is `/results/{public_token}/people/{external_user_id}` (signed reviewer) or `/lti/results/{public_token}/people/{external_user_id}` (LTI instructor).

API role `user` is canonical. `candidate` is an alias of `user`.

`path_alignment` is 0 to 100 in the pull API and the single Assignment and Grade Services line item for new launches. Line items already created in an LMS keep receiving their existing scale. The webhook does not include it.

Set `LTI_COOKIE_SECRET` in production. `ORG_SECRETS_ENCRYPTION_KEY` is only a fallback and logs a warning. The database admin key is never used to sign cookies or launch tokens. Optional `FRAME_ANCESTORS` is a list of origins separated by spaces or commas. `/api/v3/activities` is the same API as `/api/v3/protocols`. `CRON_SECRET` drains webhook retries with the region simulation cron.
