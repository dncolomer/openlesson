import { describe, expect, it } from "vitest";
import { catalogProtocolsForOrganization } from "@/lib/lti/catalog";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";

function flow(partial: Partial<VerificationFlow>): VerificationFlow {
  return {
    id: "f",
    name: "Flow",
    topic: "Problem",
    publicToken: "tok",
    organizationId: "org-a",
    ...partial,
  } as VerificationFlow;
}

describe("LTI deep-link catalog", () => {
  it("lists only protocols that belong to the launching organization", () => {
    const items = catalogProtocolsForOrganization(
      [
        flow({ id: "mine", name: "Mine", publicToken: "t1", organizationId: "org-a" }),
        flow({ id: "other-org", name: "Other org", publicToken: "t2", organizationId: "org-b" }),
        flow({ id: "personal", name: "Personal", publicToken: "t3", organizationId: undefined }),
      ],
      "org-a",
    );
    expect(items.map((item) => item.id)).toEqual(["mine"]);
    expect(items[0]).toMatchObject({ type: "protocol", name: "Mine", publicToken: "t1" });
  });

  it("skips protocols without a public token and returns nothing without an organization", () => {
    expect(
      catalogProtocolsForOrganization([flow({ id: "x", publicToken: "" as unknown as string })], "org-a"),
    ).toEqual([]);
    expect(catalogProtocolsForOrganization([flow({})], "")).toEqual([]);
  });
});
