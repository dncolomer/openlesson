import { describe, expect, it } from "vitest";
import { readRepo } from "../helpers/surface-source";
import {
  ORGANIZATION_ID_HEADER,
  ORGANIZATION_ID_REQUIRED_MESSAGE,
  parseOrganizationIdFromRecord,
  parseOrganizationIdFromSearchParams,
  parseOrganizationIdValue,
} from "@/lib/organization/request-organization";
import { ACTIVE_ORGANIZATION_STORAGE_KEY } from "@/lib/organization/active-organization-client";
import { jobMatchesOrganization } from "@/lib/regions/region-simulation-jobs";
import type { RegionSimulationJobRow } from "@/lib/regions/region-simulation-jobs";

describe("organization request targeting", () => {
  it("parses organization_id aliases", () => {
    expect(parseOrganizationIdValue(" 11111111-1111-4111-8111-111111111111 ")).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
    expect(parseOrganizationIdValue("org-1")).toBeNull();
    expect(parseOrganizationIdValue("")).toBeNull();
    const orgA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const orgB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    expect(
      parseOrganizationIdFromRecord({ organizationId: orgA, organization_id: orgB }),
    ).toBe(orgB);
    expect(parseOrganizationIdFromRecord({ organizationId: orgA })).toBe(orgA);
    expect(parseOrganizationIdFromRecord({ organizationId: "org-a" })).toBeNull();
    const params = new URLSearchParams(`organizationId=${orgA}`);
    expect(parseOrganizationIdFromSearchParams(params)).toBe(orgA);
    expect(ORGANIZATION_ID_HEADER).toBe("x-organization-id");
    expect(ORGANIZATION_ID_REQUIRED_MESSAGE).toBe("organization_id is required");
  });

  it("requires organization_id on public protocol and knowledge-region APIs", () => {
    const protocolList = readRepo("app/api/v3/protocols/route.ts");
    expect(protocolList).toContain("requireAgentRequestOrganization");
    expect(readRepo("app/api/v3/protocols/[protocolId]/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/knowledge-regions/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/protocol-settings/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/knowledge-regions/options/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/knowledge-regions/jobs/[jobId]/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/knowledge-regions/[id]/simulation/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("lib/pow-api/mcp-tools/dispatch.ts")).toContain("requireToolOrganizationId");
    expect(readRepo("lib/pow-api/mcp-tools/evidence-tools.ts")).toContain(
      "withOrganizationIdSchema",
    );
    expect(readRepo("lib/api/error-codes.ts")).toContain("organization_id_required");
  });

  it("v3 protocol and region APIs require organization_id on the request", () => {
    expect(readRepo("app/api/v3/protocols/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/knowledge-regions/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/knowledge-regions/[id]/simulation/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(
      readRepo(
        "app/api/v3/knowledge-regions/[id]/candidates/[candidateId]/uncertainty-model/route.ts",
      ),
    ).toContain("requireAgentRequestOrganization");
    expect(readRepo("app/api/v3/knowledge-regions/[id]/runs/[runId]/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/knowledge-regions/jobs/[jobId]/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/pow/keys/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/launches/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/launches/results/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/protocols/[protocolId]/people/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/protocols/[protocolId]/simulation/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/people/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("app/api/v3/protocols/unsys-seed/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("lib/regions/region-simulation-jobs.ts")).toContain("jobMatchesOrganization");
    expect(ACTIVE_ORGANIZATION_STORAGE_KEY).toBe("openlesson.activeOrganizationId");
  });

  it("matches simulation jobs to the requested organization", () => {
    const job = {
      owner_user_id: "owner-1",
      plan: { organizationId: "org-a" },
    } as RegionSimulationJobRow;
    expect(jobMatchesOrganization(job, { userId: "other", organizationId: "org-a" })).toBe(
      true,
    );
    expect(jobMatchesOrganization(job, { userId: "other", organizationId: "org-b" })).toBe(
      false,
    );
    expect(jobMatchesOrganization(job, { userId: "owner-1", organizationId: null })).toBe(
      true,
    );
  });
});
