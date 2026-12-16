import { describe, expect, it, vi } from "vitest";
import {
  ltiIdentityForPublicToken,
  ltiPublicLaunchLearnerFromMe,
} from "@/lib/lti/auto-claim";
import {
  isLtiParticipantIdentity,
  ltiDisplayName,
  ltiParticipantIdentity,
  ltiSubjectFromIdentity,
} from "@/lib/lti/identity";

describe("lti identity", () => {
  it("builds a stable identity from issuer and sub", () => {
    expect(ltiParticipantIdentity("https://school.brightspace.com", "user-9")).toBe(
      "lti:https://school.brightspace.com:user-9",
    );
    expect(isLtiParticipantIdentity("lti:https://school.brightspace.com:user-9")).toBe(true);
    expect(isLtiParticipantIdentity("ada")).toBe(false);
    expect(ltiParticipantIdentity("", "user-9")).toBe("");
    expect(
      ltiSubjectFromIdentity("lti:https://school.brightspace.com:user-9", "https://school.brightspace.com"),
    ).toBe("user-9");
    expect(
      ltiSubjectFromIdentity("lti:https://other.example:user-9", "https://school.brightspace.com"),
    ).toBe("");
  });

  it("prefers name then given+family then email", () => {
    expect(ltiDisplayName({ name: "Ada Lovelace", email: "ada@example.com" })).toBe(
      "Ada Lovelace",
    );
    expect(ltiDisplayName({ given_name: "Ada", family_name: "Lovelace" })).toBe("Ada Lovelace");
    expect(ltiDisplayName({ email: "ada@example.com" })).toBe("ada@example.com");
  });

  it("keeps LMS display name on the public student canvas claim", async () => {
    expect(
      ltiPublicLaunchLearnerFromMe({
        token: "flow-tok",
        payload: {
          flowToken: "flow-tok",
          identity: "lti:https://moodle.example.edu:user-9",
          displayName: "Ada Lovelace",
        },
      }),
    ).toEqual({
      identity: "lti:https://moodle.example.edu:user-9",
      displayName: "Ada Lovelace",
    });
    expect(
      ltiPublicLaunchLearnerFromMe({
        token: "flow-tok",
        payload: { flowToken: "other", identity: "ada", displayName: "Ada" },
      }),
    ).toBeNull();
    const fetchMock = vi.fn(async () =>
      Response.json({
        flowToken: "flow-tok",
        identity: "ada",
        displayName: "Ada",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(ltiIdentityForPublicToken("flow-tok")).resolves.toBe("ada");
    vi.unstubAllGlobals();
  });
});
