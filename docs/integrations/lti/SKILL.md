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
| Learner resource link | `/a/{token}?lti=1` (canvas) |
| Instructor or Submission Review | `/results/{token}` (class view: Reference, Skills, AI use) |
| Resource link with no protocol | Instructors return to `/lti/deep-link`. Learners get 400. |

`/v/{token}`, `/editor/{draft}`, and `/lti/results/{token}` redirect or still render the same pages.

Professor steps in both LMS: Add activity → pick or create a catalog problem (optional reference solve) → get the problem ready → read-only uncertainty tree → students on the canvas → class view.

## One result

New launches post one Assignment and Grade Services line item. The number is `path_alignment` from 0 to 100. Line items already created in the LMS are still updated and are not replaced. Moodle Grade and Canvas LMS submission review open the class view.

The session cookie is `us_lti_launch` (`HttpOnly`, `SameSite=None`, `Secure`) with `source: lti`. Signed launches set `source: signed` on the same cookie.

Hosted pages send `frame-ancestors 'self'` plus each registered platform origin. Set `LTI_COOKIE_SECRET` so launch cookies are not signed with any other application secret.
