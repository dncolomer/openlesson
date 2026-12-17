import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { frameAncestorsDirective, frameAncestorsFromEnv } from "@/lib/security/frame-ancestors";

let cachedAncestors: { at: number; origins: string[] } | null = null;

async function frameAncestorOrigins(supabaseUrl: string | undefined): Promise<string[]> {
  const fromEnv = frameAncestorsFromEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) return fromEnv;
  if (cachedAncestors && Date.now() - cachedAncestors.at < 60_000) {
    return [...fromEnv, ...cachedAncestors.origins];
  }
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
  try {
    const [platforms, allowlist] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/lti_platforms?select=issuer`, { headers }).then((res) =>
        res.ok ? res.json() : [],
      ),
      fetch(`${supabaseUrl}/rest/v1/organization_frame_ancestors?select=origin`, { headers }).then(
        (res) => (res.ok ? res.json() : []),
      ),
    ]);
    const origins = [
      ...(Array.isArray(platforms) ? platforms : []).map((row: { issuer?: string }) => row.issuer || ""),
      ...(Array.isArray(allowlist) ? allowlist : []).map((row: { origin?: string }) => row.origin || ""),
    ];
    cachedAncestors = { at: Date.now(), origins };
    return [...fromEnv, ...origins];
  } catch {
    return fromEnv;
  }
}

function withFrameAncestors(response: NextResponse, origins: string[]): NextResponse {
  response.headers.set("Content-Security-Policy", frameAncestorsDirective(origins));
  return response;
}

export async function proxy(request: NextRequest) {
  const requestId = request.headers.get("x-request-id")?.trim() || crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Skip middleware if Supabase is not configured
  const ancestors = await frameAncestorOrigins(supabaseUrl);
  if (!supabaseUrl || !supabaseAnonKey) {
    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set("x-request-id", requestId);
    return withFrameAncestors(res, ancestors);
  }

  let supabaseResponse = NextResponse.next({ request: { headers: requestHeaders } });
  supabaseResponse.headers.set("x-request-id", requestId);

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request: { headers: requestHeaders } });
          supabaseResponse.headers.set("x-request-id", requestId);
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session if expired
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  const publicRoutes = [
    "/pricing",
    "/proof-of-work",
    "/v/",
    "/a/",
    "/author/",
    "/results/",
    "/launch/",
    "/regions/",
    "/lti/",
    "/prepare/",
    "/preview/",
    "/demo/",
  ];
  const isPublicRoute =
    pathname === "/demo" || publicRoutes.some((route) => pathname.startsWith(route));

  if (isPublicRoute) {
    return withFrameAncestors(supabaseResponse, ancestors);
  }

  void user;

  return withFrameAncestors(supabaseResponse, ancestors);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)",
  ],
};
