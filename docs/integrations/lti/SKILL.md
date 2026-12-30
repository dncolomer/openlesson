---
name: lti-integration
description: Connect an LMS to Uncertain Systems with LTI 1.3. The same hosted pages as a signed launch.
---

# Uncertain Systems LTI 1.3

Course platforms open the same hosted pages as a signed launch. Only the on-screen wording differs: instructor, student, and class in an LMS; author, user, and group on a signed launch.

**Login:** `GET` or `POST /lti/login`  
**Launch:** `POST /lti/launch`  
**Tool keys:** `GET /lti/jwks`

Register the platform issuer, client id, auth login URL, token URL, and JWKS URL for the organization. Uncertain Systems checks `iss`, `client_id`, and `target_link_uri`, then the platform `id_token`.

## Where people land

Moodle and Canvas LMS share this LTI 1.3 stack. Launches never open knowledge-region screens.

| Launch | Page |
| --- | --- |
| Deep linking (instructor) | `/lti/deep-link` (Add activity), then the editor at `/author/{draft}` |
| Edit an existing activity | Class view **Edit activity**, or a signed author launch with `activity_id`. Saves update that protocol. |
| Learner resource link | `/a/{token}?lti=1` (canvas) |
| Instructor or Submission Review | `/lti/results/{token}` (class view: Reference Proximity, Mental Model Maturity, Skills, AI use). One person: `/lti/results/{token}/people/{external_user_id}` |
| Resource link with no protocol | Instructors return to `/lti/deep-link`. Learners get 400. |

`/v/{token}` and `/editor/{draft}` still render the same pages. LTI results stay on `/lti/results/{token}`. Signed reviewers use `/results/{token}`. Leftover `/lti/regions/*` opens Add activity. Leftover `/regions/*` opens `/`. Leftover `/demo/region/*` and `/demo/canvas` open `/demo`. Presentation hub: `/demo` (canvas launch, visual results, Moodle walkthrough).

Professor steps in both LMS: Add activity → pick or create a catalog problem (optional reference solve) → get the problem ready → read-only uncertainty tree → students on the canvas → class view. Instructors can open **Edit activity** from the class view. That reopens the editor for the same protocol in the same organization. Saving updates the activity; it does not mint a second resource. People who already completed a run keep `activity_revision` for the version they ran.

Signed author launches with `activity_id` are the same edit path outside an LMS. The Thank You page after save also has **Edit activity**.

## One result

New launches post one Assignment and Grade Services line item. The number is `path_alignment` from 0 to 100. Line items already created in the LMS are still updated and are not replaced. Moodle Grade and Canvas LMS submission review open the class view.

The session cookie is `us_lti_launch` (`HttpOnly`, `SameSite=None`, `Secure`) with `source: lti`. Signed launches set `source: signed` on the same cookie.

When the launch includes `https://purl.imsglobal.org/spec/lti/claim/launch_presentation` `return_url` (or custom `return_url` / `return_label`), the editor, canvas, and class overview show a **Back** control for the session. Custom `return_label` becomes **Back to {label}**. Leaving this way does not complete the activity. Deep Linking `deep_link_return_url` is not used for this control.

Hosted pages send `frame-ancestors 'self'` plus each registered platform origin. Set `LTI_COOKIE_SECRET` so launch cookies are not signed with any other application secret.

## Filming the professor journey

Always-working walkthroughs (seeded catalog problem, read-only tree, three labelled simulated student runs, class readings). No live embeddings call:

| LMS | Path |
| --- | --- |
| Presentation hub | `/demo` |
| Always-on Moodle walkthrough | `/demo/moodle` |
| Canvas with the PI-201 problem | `/demo/work` |
| Visual class results | `/demo/results` |
| Retired Canvas LMS film (`/demo/canvas`) | Redirects to `/demo` |

Hosted Moodle: `https://unsys-moodle-demo.up.railway.app` (University of Rookmere PI-201, plus Universidade Aberta). The local Canvas LMS sandbox lives in the `canvas-lms-sandbox` repository.

Each demo uses catalog problem **PI-201 · P(sick | +)**. Simulated student runs cover Reference (distance to the reference embeddings and Uncertainty reduction), Skills, and AI use. They are labelled simulated and are never mixed into live stored distances.

If a known demo protocol has no stored distances yet, the class view shows that labelled simulated set so the readings can be filmed without a production database write.

Railway: Moodle seed scripts are demo data only. Seed-on-start is already configured. This change does not edit Railway settings, env, secrets, or services. A later redeploy of the Moodle service reapplies seed. Do not change Vercel settings.

Operator follow-up in the LMS sandbox repos (not this PR; those remotes were not writable here):

- `unsys-moodle`: keep PI-201 as the catalog activity, add a few demo students with the existing student password, and rewrite `docs/railway-demo.md` to the six professor steps (no knowledge-region wizard). Redeploy applies seed. No new env vars.
- `canvas-lms-sandbox`: seed the PI-201 catalog assignment, teacher, and three students, and rewrite the README filming steps to the same journey.
