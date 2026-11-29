import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildAuthorizationServerMetadata,
  buildProtectedResourceMetadata,
} from "@/lib/pow-api/mcp-oauth/metadata";
import { buildMcpOAuthDiscovery } from "@/lib/pow-api/mcp-proof-of-work-catalog";
import { verifyPkceChallenge } from "@/lib/pow-api/mcp-oauth/crypto";
import { parseRequestedScopes } from "@/lib/pow-api/mcp-oauth/config";
import crypto from "crypto";

describe("mcp oauth metadata", () => {
  it("exposes protected resource metadata for the MCP endpoint", () => {
    const metadata = buildProtectedResourceMetadata("https://uncertain.systems");
    expect(metadata.resource).toBe("https://uncertain.systems/api/mcp");
    expect(metadata.authorization_servers).toEqual(["https://uncertain.systems"]);
    expect(metadata.scopes_supported).toContain("protocols:read");
    expect(metadata.scopes_supported).toContain("protocols:write");
    expect(metadata.scopes_supported).toContain("knowledge-regions:read");
    expect(metadata.scopes_supported).toContain("knowledge-regions:write");
    expect(metadata.scopes_supported).toContain("*");
    expect(metadata.scopes_supported).not.toContain("workspaces:read");
    expect(metadata.scopes_supported).not.toContain("workspaces:write");
  });

  it("exposes authorization server metadata with OAuth endpoints", () => {
    const metadata = buildAuthorizationServerMetadata("https://uncertain.systems");
    expect(metadata.issuer).toBe("https://uncertain.systems");
    expect(metadata.authorization_endpoint).toBe("https://uncertain.systems/api/oauth/authorize");
    expect(metadata.token_endpoint).toBe("https://uncertain.systems/api/oauth/token");
    expect(metadata.registration_endpoint).toBe("https://uncertain.systems/api/oauth/register");
    expect(metadata.code_challenge_methods_supported).toEqual(["S256"]);
    expect(metadata.client_id_metadata_document_supported).toBe(true);
  });

  it("does not send coding agents to login or consent pages", () => {
    const authorize = readFileSync(
      join(__dirname, "../../app/api/oauth/authorize/route.ts"),
      "utf8",
    );
    expect(authorize).not.toContain("/login");
    expect(authorize).not.toContain("/oauth/consent");
    expect(authorize).toContain("access_denied");
  });

  it("builds dashboard discovery URLs", () => {
    const discovery = buildMcpOAuthDiscovery("https://uncertain.systems");
    expect(discovery.resource).toBe("https://uncertain.systems/api/mcp");
    expect(discovery.protected_resource_metadata).toBe(
      "https://uncertain.systems/.well-known/oauth-protected-resource/api/mcp"
    );
  });
});

describe("mcp oauth helpers", () => {
  it("verifies PKCE S256 challenges", () => {
    const verifier = "test-verifier-123";
    const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
    expect(verifyPkceChallenge(verifier, challenge, "S256")).toBe(true);
    expect(verifyPkceChallenge("wrong", challenge, "S256")).toBe(false);
  });

  it("defaults requested scopes when none are provided and rejects legacy workspaces:* scopes", () => {
    expect(parseRequestedScopes(undefined)).toEqual(["*"]);
    expect(parseRequestedScopes("protocols:read knowledge-regions:write")).toEqual([
      "protocols:read",
      "knowledge-regions:write",
    ]);
    expect(parseRequestedScopes("workspaces:read workspaces:write")).toEqual([]);
  });
});