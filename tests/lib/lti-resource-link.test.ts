import { describe, expect, it } from "vitest";
import {
  ltiResourceTarget,
  ownerInOrganization,
  protocolInLaunchOrganization,
  regionInLaunchOrganization,
} from "@/lib/lti/resource-link";

describe("ltiResourceTarget", () => {
  it("reads flow_token from custom claims", () => {
    expect(ltiResourceTarget({ custom: { flow_token: "abc" } })).toEqual({
      kind: "flow",
      flowToken: "abc",
    });
  });

  it("ignores region_id and create_region so launches stay on catalog problems", () => {
    expect(ltiResourceTarget({ custom: { region_id: "reg-1" } })).toBeNull();
    expect(ltiResourceTarget({ custom: { action: "create_region" } })).toBeNull();
    expect(
      ltiResourceTarget({ custom: { region_id: "reg-1", flow_token: "abc" } }),
    ).toEqual({
      kind: "flow",
      flowToken: "abc",
    });
  });

  it("parses public flow paths from target_link_uri", () => {
    expect(
      ltiResourceTarget({ targetLinkUri: "https://uncertain.systems/v/tok%2Fen" }),
    ).toEqual({
      kind: "flow",
      flowToken: "tok/en",
      flowKind: "verification",
    });
  });

  it("refuses owners outside the organization", () => {
    expect(ownerInOrganization("u1", ["u1", "u2"])).toBe(true);
    expect(ownerInOrganization("u9", ["u1"])).toBe(false);
    expect(ownerInOrganization("", ["u1"])).toBe(false);
  });

  it("scopes regions and protocols to the launching organization when organization_id is set", () => {
    expect(
      regionInLaunchOrganization(
        { owner_user_id: "u1", organization_id: "org-a" },
        { organizationId: "org-a", memberIds: ["u1"] },
      ),
    ).toBe(true);
    expect(
      regionInLaunchOrganization(
        { owner_user_id: "u1", organization_id: "org-b" },
        { organizationId: "org-a", memberIds: ["u1"] },
      ),
    ).toBe(false);
    expect(
      regionInLaunchOrganization(
        { owner_user_id: "u1", organization_id: null },
        { organizationId: "org-a", memberIds: ["u1"] },
      ),
    ).toBe(true);
    expect(
      protocolInLaunchOrganization(
        { ownerUserId: "u1", organizationId: "org-b" },
        { organizationId: "org-a", memberIds: ["u1"] },
      ),
    ).toBe(false);
    expect(
      protocolInLaunchOrganization(
        { ownerUserId: "u1", organizationId: "org-a" },
        { organizationId: "org-a", memberIds: ["other"] },
      ),
    ).toBe(true);
  });
});
