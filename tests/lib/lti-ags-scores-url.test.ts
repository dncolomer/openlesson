import { describe, expect, it } from "vitest";
import { agsScoresUrl } from "@/lib/lti/ags";

describe("agsScoresUrl", () => {
  it("inserts /scores before the query string", () => {
    expect(
      agsScoresUrl("https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem?type_id=1"),
    ).toBe("https://lms.example/mod/lti/services.php/2/lineitems/3/lineitem/scores?type_id=1");
  });

  it("appends /scores to a plain line item URL", () => {
    expect(agsScoresUrl("https://lms.example/ags/lineitems/9")).toBe(
      "https://lms.example/ags/lineitems/9/scores",
    );
    expect(agsScoresUrl("https://lms.example/ags/lineitems/9/")).toBe(
      "https://lms.example/ags/lineitems/9/scores",
    );
  });
});
