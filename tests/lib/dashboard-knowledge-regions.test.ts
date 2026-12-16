import { describe, expect, it } from "vitest";
import { DASHBOARD_TOP_NAV_ITEMS } from "@/lib/dashboard-nav";
import {
  dashboardKnowledgeRegionCreateHref,
  dashboardKnowledgeRegionHref,
  presentDashboardKnowledgeRegions,
} from "@/lib/dashboard-knowledge-regions";
import {
  knowledgeRegionCreateOffersFlowSelect,
  productRegionEditPath,
  productRegionNewPath,
  productRegionPagePath,
} from "@/lib/product-flow";

describe("dashboard knowledge regions", () => {
  it("lists owner regions as Protocols and skips path-text embeddings", () => {
    const regions = presentDashboardKnowledgeRegions(
      [
        {
          id: "r-learn",
          name: "Skip",
          owner_user_id: "me",
          subject_count: 2,
          created_at: "2026-01-01",
        },
        {
          id: "r-v",
          name: "Limits",
          owner_user_id: "me",
          subject_count: 4,
          created_at: "2026-05-02",
        },
        {
          id: "r-voice",
          name: "Limits · Path + Text",
          owner_user_id: "me",
          subject_count: 4,
          created_at: "2026-05-03",
          embedding_model_id: "flowcfg-pathtext-v1-d96",
        },
        {
          id: "r-c",
          name: "Priors",
          owner_user_id: "me",
          description: "thin",
          subject_count: 1,
          created_at: "2026-05-01",
        },
        {
          id: "other",
          name: "Gone",
          owner_user_id: "them",
          subject_count: 1,
        },
      ],
      "me",
    );
    expect(regions.map((row) => row.id)).toEqual(["r-v", "r-c", "r-learn"]);
    expect(regions[0]).toMatchObject({
      id: "r-v",
      name: "Limits",
      description: null,
      workspaceTitle: "Protocols",
      subjectCount: 4,
      createdAt: "2026-05-02",
    });
    expect(regions[0]).not.toHaveProperty("kind");
    expect(regions[1]?.workspaceTitle).toBe("Protocols");
    expect(regions[1]?.description).toBe("thin");
    const leftoverSolve = presentDashboardKnowledgeRegions(
      [
        {
          id: "r-s",
          name: "Limits cohort",
          owner_user_id: "me",
          subject_count: 3,
          created_at: "2026-06-01",
        },
      ],
      "me",
    );
    expect(leftoverSolve[0]?.workspaceTitle).toBe("Protocols");
    expect(dashboardKnowledgeRegionHref("r-s")).toBe(productRegionPagePath("r-s"));
    expect(dashboardKnowledgeRegionHref("r-1")).toBe("/lti/regions/r-1");
    expect(productRegionPagePath("r-c")).toBe("/lti/regions/r-c");
    expect(productRegionEditPath("r-1")).toBe("/lti/regions/r-1/edit");
    expect(dashboardKnowledgeRegionCreateHref()).toBe(productRegionNewPath());
    expect(knowledgeRegionCreateOffersFlowSelect(0)).toEqual({
      canSelectExistingFlow: false,
      needsCreateFlowFirst: true,
    });
    expect(knowledgeRegionCreateOffersFlowSelect(2).canSelectExistingFlow).toBe(true);
  });

  it("does not list leftover Knowledge Regions on dashboard top nav", () => {
    expect(DASHBOARD_TOP_NAV_ITEMS.map((item) => item.id)).toEqual(["home", "protocols"]);
    expect(DASHBOARD_TOP_NAV_ITEMS.map((item) => item.label)).not.toContain("Knowledge Regions");
  });

  it("keeps teammate regions when listing an organization catalog", () => {
    const regions = presentDashboardKnowledgeRegions([
      {
        id: "mine",
        name: "Mine",
        owner_user_id: "me",
        subject_count: 2,
        created_at: "2026-05-02",
      },
      {
        id: "theirs",
        name: "Theirs",
        owner_user_id: "them",
        subject_count: 1,
        created_at: "2026-05-03",
      },
    ]);
    expect(regions.map((row) => row.id)).toEqual(["theirs", "mine"]);
  });

});
