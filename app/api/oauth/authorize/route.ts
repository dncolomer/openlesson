import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient, redirectUriAllowed } from "@/lib/pow-api/mcp-oauth/clients";
import { getAppOrigin, getMcpResourceUri } from "@/lib/pow-api/mcp-oauth/config";
import { getServiceClient } from "@/lib/pow-api/auth";

export const runtime = "nodejs";

function oauthErrorRedirect(redirectUri: string | null, error: string, state?: string | null) {
  if (!redirectUri) {
    return NextResponse.json({ error }, { status: 400 });
  }
  const url = new URL(redirectUri);
  url.searchParams.set("error", error);
  if (state) url.searchParams.set("state", state);
  return NextResponse.redirect(url);
}

export async function GET(req: NextRequest) {
  const origin = getAppOrigin(req);
  const params = req.nextUrl.searchParams;
  const responseType = params.get("response_type");
  const clientId = params.get("client_id");
  const redirectUri = params.get("redirect_uri");
  const codeChallenge = params.get("code_challenge");
  const codeChallengeMethod = params.get("code_challenge_method") || "S256";
  const resource = params.get("resource") || getMcpResourceUri(origin);
  const state = params.get("state");

  if (responseType !== "code") {
    return oauthErrorRedirect(redirectUri, "unsupported_response_type", state);
  }
  if (!clientId || !redirectUri || !codeChallenge) {
    return oauthErrorRedirect(redirectUri, "invalid_request", state);
  }
  if (codeChallengeMethod !== "S256") {
    return oauthErrorRedirect(redirectUri, "invalid_request", state);
  }

  const expectedResource = getMcpResourceUri(origin);
  if (resource !== expectedResource) {
    return oauthErrorRedirect(redirectUri, "invalid_target", state);
  }

  const supabase = await getServiceClient();
  const client = await getOAuthClient(supabase, clientId);
  if (!client || !redirectUriAllowed(client, redirectUri)) {
    return oauthErrorRedirect(redirectUri, "invalid_client", state);
  }

  return oauthErrorRedirect(redirectUri, "access_denied", state);
}