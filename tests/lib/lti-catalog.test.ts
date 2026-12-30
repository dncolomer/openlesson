import { describe, expect, it } from "vitest";
import {
  catalogHostProblemsForPicker,
  catalogProtocolsForOrganization,
  catalogRegionsForOrganization,
  contentInLaunchOrganization,
} from "@/lib/lti/catalog";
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
        flow({
          id: "mine",
          name: "Mine",
          publicToken: "t1",
          organizationId: "org-a",
          embeddingsProblemId: "rprob_1",
        }),
        flow({
          id: "other-org",
          name: "Other org",
          publicToken: "t2",
          organizationId: "org-b",
          embeddingsProblemId: "rprob_2",
        }),
        flow({ id: "personal", name: "Personal", publicToken: "t3", organizationId: undefined }),
        flow({
          id: "no-host",
          name: "No host",
          publicToken: "t4",
          organizationId: "org-a",
        }),
      ],
      "org-a",
    );
    expect(items.map((item) => item.id)).toEqual(["mine"]);
    expect(items[0]).toMatchObject({
      type: "protocol",
      name: "Mine",
      publicToken: "t1",
      embeddingsProblemId: "rprob_1",
    });
  });

  it("skips protocols without a public token and returns nothing without an organization", () => {
    expect(
      catalogProtocolsForOrganization([flow({ id: "x", publicToken: "" as unknown as string })], "org-a"),
    ).toEqual([]);
    expect(catalogProtocolsForOrganization([flow({})], "")).toEqual([]);
  });

  it("lists only knowledge regions that belong to the launching organization", () => {
    const items = catalogRegionsForOrganization(
      [
        { id: "mine", name: "Mine", organization_id: "org-a" },
        { id: "other-org", name: "Other org", organization_id: "org-b" },
        { id: "personal", name: "Personal", organization_id: null },
      ],
      "org-a",
    );
    expect(items.map((item) => item.id)).toEqual(["mine"]);
    expect(items[0]).toMatchObject({ type: "region", name: "Mine" });
    expect(catalogRegionsForOrganization([{ id: "x", organization_id: "org-a" }], "")).toEqual([]);
    expect(contentInLaunchOrganization("org-a", "org-a")).toBe(true);
    expect(contentInLaunchOrganization("org-b", "org-a")).toBe(false);
    expect(contentInLaunchOrganization(null, "org-a")).toBe(false);
  });

  it("lists host catalog problems with tags and version", () => {
    const items = catalogHostProblemsForPicker([
      {
        id: "ready",
        title: "Bayes",
        statement: "Compute PPV.",
        tags: ["bayes"],
        version: 2,
        published_version: 2,
        visibility: "org",
        starting_canvas: null,
        references: [],
        host_response: {},
        reference_count: 1,
        labelled_count: 3,
        has_tree: true,
      },
    ]);
    expect(items).toEqual([
      {
        type: "catalog_problem",
        id: "ready",
        name: "Bayes",
        challenge: "Compute PPV.",
        tags: ["bayes"],
        version: 2,
        visibility: "org",
      },
    ]);
  });
});
