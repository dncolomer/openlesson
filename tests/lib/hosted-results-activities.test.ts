import { describe, expect, it } from "vitest";
import { presentHostedOrgActivities } from "@/lib/lti/hosted-results-activities";

const ORG = "org-1";
const MEMBERS = ["owner-ada"];

describe("presentHostedOrgActivities", () => {
  it("returns no switcher options for LTI results", () => {
    expect(
      presentHostedOrgActivities({
        door: "lti",
        current: { token: "tok-a", name: "A" },
        flows: [
          { publicToken: "tok-a", name: "A", organizationId: ORG, ownerUserId: "owner-ada" },
          { publicToken: "tok-b", name: "B", organizationId: ORG, ownerUserId: "owner-ada" },
        ],
        organizationId: ORG,
        memberIds: MEMBERS,
      }),
    ).toEqual([]);
  });

  it("lists hosted org activities and keeps the requested token", () => {
    const options = presentHostedOrgActivities({
      door: "signed",
      current: { token: "tok-a", name: "Limits" },
      flows: [
        { publicToken: "tok-b", name: "Bayes", organizationId: ORG, ownerUserId: "owner-ada" },
        { publicToken: "tok-c", name: "Other org", organizationId: "org-2", ownerUserId: "someone" },
        { publicToken: "tok-d", name: "Archived", organizationId: ORG, archivedAt: "2026-01-01T00:00:00.000Z" },
        { publicToken: "tok-a", name: "Limits from store", organizationId: ORG, ownerUserId: "owner-ada" },
      ],
      organizationId: ORG,
      memberIds: MEMBERS,
    });
    expect(options.map((row) => row.token)).toEqual(["tok-b", "tok-a"]);
    expect(options.find((row) => row.token === "tok-a")?.name).toBe("Limits");
  });
});
