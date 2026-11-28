import { describe, expect, it } from "vitest";
import { dashboardUsesAgenticKeys } from "@/lib/dashboard-agent-access";

describe("dashboardUsesAgenticKeys (credits-only)", () => {
  it("enables API key management for all authenticated accounts", () => {
    expect(dashboardUsesAgenticKeys({ usagePlan: "credits", canUseAgentApi: true })).toBe(true);
    expect(dashboardUsesAgenticKeys({ usagePlan: "inactive", userIsAdmin: false })).toBe(true);
    expect(dashboardUsesAgenticKeys({ userIsAdmin: true })).toBe(true);
  });
});
