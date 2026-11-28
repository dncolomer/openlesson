import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as GET_PROTOCOLS, POST as POST_PROTOCOLS } from "@/app/api/v3/protocols/route";
import { GET as GET_REGIONS, POST as POST_REGIONS } from "@/app/api/v3/knowledge-regions/route";

describe("v3 REST routes authentication & validation", () => {
  it("returns 401 without Bearer token on protocols and knowledge-regions routes", async () => {
    expect((await GET_PROTOCOLS(new NextRequest("http://localhost/api/v3/protocols"))).status).toBe(
      401,
    );
    expect(
      (
        await POST_PROTOCOLS(
          new NextRequest("http://localhost/api/v3/protocols", {
            method: "POST",
            body: "{}",
          }),
        )
      ).status,
    ).toBe(401);
    expect(
      (await GET_REGIONS(new NextRequest("http://localhost/api/v3/knowledge-regions"))).status,
    ).toBe(401);
    expect(
      (
        await POST_REGIONS(
          new NextRequest("http://localhost/api/v3/knowledge-regions", {
            method: "POST",
            body: "{}",
          }),
        )
      ).status,
    ).toBe(401);
  });
});
