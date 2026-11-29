import { describe, expect, it } from "vitest";
import { readRepo } from "../helpers/surface-source";
import {
  ORGANIZATION_SWITCHED_EVENT,
  PLATFORM_ORG_ADMIN_EMAIL,
  canListAllOrganizations,
  isMissingOrganizationIdColumn,
  isMissingOrganizationMembersTable,
  ORGANIZATION_SWITCHER_VISIBLE_LIMIT,
  parseOrganizationMemberAdminFlag,
  sortOrganizationMemberships,
  visibleOrganizationMemberships,
  wouldLeaveOrganizationWithoutAdmin,
} from "@/lib/organization/membership";

describe("organization membership", () => {
  it("gives uncertainsystems@gmail.com and platform admins every organization", () => {
    expect(PLATFORM_ORG_ADMIN_EMAIL).toBe("uncertainsystems@gmail.com");
    expect(
      canListAllOrganizations({ email: "uncertainsystems@gmail.com" }),
    ).toBe(true);
    expect(
      canListAllOrganizations({ email: "  UncertainSystems@gmail.com " }),
    ).toBe(true);
    expect(canListAllOrganizations({ isAdmin: true, email: "other@example.com" })).toBe(
      true,
    );
    expect(canListAllOrganizations({ email: "member@example.com" })).toBe(false);
    expect(canListAllOrganizations({ isAdmin: false, email: null })).toBe(false);
  });

  it("detects a missing organization_members relation", () => {
    expect(isMissingOrganizationMembersTable(null)).toBe(false);
    expect(isMissingOrganizationMembersTable({ code: "42P01" })).toBe(true);
    expect(isMissingOrganizationMembersTable({ code: "PGRST205" })).toBe(true);
    expect(
      isMissingOrganizationMembersTable({
        message: "Could not find the table 'public.organization_members' in the schema cache",
      }),
    ).toBe(true);
  });

  it("parses member role flags and blocks demoting the last admin", () => {
    expect(parseOrganizationMemberAdminFlag({ is_org_admin: true })).toBe(true);
    expect(parseOrganizationMemberAdminFlag({ isOrgAdmin: false })).toBe(false);
    expect(parseOrganizationMemberAdminFlag({ role: "admin" })).toBe(true);
    expect(parseOrganizationMemberAdminFlag({ role: "Member" })).toBe(false);
    expect(parseOrganizationMemberAdminFlag({})).toBe(null);

    const rows = [
      { userId: "a", isOrgAdmin: true },
      { userId: "b", isOrgAdmin: false },
    ];
    expect(wouldLeaveOrganizationWithoutAdmin(rows, "a")).toBe(true);
    expect(wouldLeaveOrganizationWithoutAdmin(rows, "b")).toBe(false);
    expect(
      wouldLeaveOrganizationWithoutAdmin(
        [
          { userId: "a", isOrgAdmin: true },
          { userId: "c", isOrgAdmin: true },
        ],
        "a",
      ),
    ).toBe(false);
  });

  it("caps the org switcher list and filters by name or slug", () => {
    const orgs = Array.from({ length: 12 }, (_, index) => ({
      organizationId: `org-${index}`,
      name: index === 0 ? "Proven" : `Workspace ${index}`,
      slug: index === 0 ? "proven" : `workspace-${index}`,
      kind: "team",
      isOrgAdmin: index === 0,
      isActive: index === 0,
    }));
    const empty = visibleOrganizationMemberships(orgs, "", { activeId: "org-0" });
    expect(empty.items).toHaveLength(ORGANIZATION_SWITCHER_VISIBLE_LIMIT);
    expect(empty.items[0]?.name).toBe("Proven");
    expect(empty.truncated).toBe(true);
    expect(empty.total).toBe(12);

    const filtered = visibleOrganizationMemberships(orgs, "proven");
    expect(filtered.items.map((org) => org.slug)).toEqual(["proven"]);
    expect(filtered.truncated).toBe(false);
  });

  it("sorts memberships by name then id", () => {
    const sorted = sortOrganizationMemberships([
      {
        organizationId: "b",
        name: "Zeta",
        slug: "zeta",
        kind: "team",
        isOrgAdmin: false,
        isActive: false,
      },
      {
        organizationId: "a",
        name: "Alpha",
        slug: "alpha",
        kind: "personal",
        isOrgAdmin: true,
        isActive: true,
      },
    ]);
    expect(sorted.map((item) => item.name)).toEqual(["Alpha", "Zeta"]);
  });

  it("keeps prior orgs when accepting an invite and lists members from memberships", () => {
    const accept = readRepo("lib/organization/accept-invite.ts");
    expect(accept).toContain("upsertOrganizationMembership");
    expect(accept).not.toContain("archived_at");
    expect(accept).not.toContain("organization_id: null");

    const rpc = readRepo("supabase/archive/migrations-pre-20261128/20261126140000_organization_members.sql");
    expect(rpc).toContain("CREATE TABLE IF NOT EXISTS public.organization_members");
    expect(rpc).toContain("ON CONFLICT (user_id, organization_id) DO NOTHING");
    expect(rpc).toContain("already_member");
    expect(rpc).not.toContain("AND kind = 'personal'");

    const store = readRepo("lib/organization/membership-store.ts");
    expect(store).toContain("export async function setOrganizationMemberRole");
    expect(store).toContain("export async function loadActiveOrganizationId");
    expect(store).toContain("listOrganizationMemberships");
    expect(store).toContain("switchActiveOrganization");
    expect(store).toContain("listOrganizationMemberRows");
    expect(store).toContain("removeOrganizationMembership");

    expect(readRepo("scripts/provision-org.mjs")).toContain("add-user");
    expect(ORGANIZATION_SWITCHED_EVENT).toBe("openlesson:organization-switched");

    const protocolOrg = readRepo(
      "supabase/archive/migrations-pre-20261128/20261126150000_protocol_organization.sql",
    );
    expect(protocolOrg).toContain("verify_flows");
    expect(protocolOrg).toContain("knowledge_regions");
    expect(protocolOrg).toContain("ADD COLUMN IF NOT EXISTS organization_id");

    expect(isMissingOrganizationIdColumn({ message: "column organization_id does not exist" })).toBe(
      true,
    );
    expect(isMissingOrganizationIdColumn({ message: "owner_user_id missing" })).toBe(false);

    expect(readRepo("app/api/v3/protocols/route.ts")).toContain("requireAgentRequestOrganization");
    expect(readRepo("app/api/v3/knowledge-regions/route.ts")).toContain(
      "requireAgentRequestOrganization",
    );
    expect(readRepo("lib/regions/region-simulation-persistence.ts")).toContain("organization_id");
  });
});
