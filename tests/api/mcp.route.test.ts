import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as GET_MCP, POST as POST_MCP } from "@/app/api/mcp/route";

describe("/api/mcp transport route", () => {
  it("returns endpoint discovery on unauthenticated GET and 401 WWW-Authenticate on unauthenticated POST", async () => {
    const getRes = await GET_MCP(new NextRequest("https://uncertain.systems/api/mcp"));
    expect(getRes.status).toBe(200);
    const text = await getRes.text();
    expect(text).toContain("/api/mcp");

    const postRes = await POST_MCP(
      new NextRequest("https://uncertain.systems/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
      }),
    );
    expect(postRes.status).toBe(401);
    expect(postRes.headers.get("WWW-Authenticate")).toContain("Bearer");
  });
});
