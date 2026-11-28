import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isFreeTierAllowedPath } from "@/lib/free-tier";

export async function proxy(request: NextRequest) {
  const requestId = request.headers.get("x-request-id")?.trim() || crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Skip middleware if Supabase is not configured
  if (!supabaseUrl || !supabaseAnonKey) {
    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set("x-request-id", requestId);
    return res;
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

  // Protected routes - require authentication
  const protectedRoutes = ["/dashboard"];
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));

  // Public routes that skip all auth redirects (shareable session links)
  const publicRoutes = [
    "/pricing",
    "/verify/session",
    "/v/",
  ];
  const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route));

  if (isPublicRoute) {
    return supabaseResponse;
  }

  const authRoutes = ["/login", "/register"];
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  if (isProtectedRoute && !user) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isAuthRoute) {
    // Prefer completing an invite over redirecting straight to dashboard.
    const inviteTokenParam =
      request.nextUrl.searchParams.get("inviteToken") ||
      request.nextUrl.searchParams.get("invite");
    const inviteReturn = request.nextUrl.searchParams.get("returnUrl");
    const postAuthRedirect = request.nextUrl.searchParams.get("redirect");

    if (inviteTokenParam?.trim()) {
      return NextResponse.redirect(
        new URL(`/invite/${encodeURIComponent(inviteTokenParam.trim())}`, request.url)
      );
    }
    if (inviteReturn?.startsWith("/invite/")) {
      return NextResponse.redirect(new URL(inviteReturn, request.url));
    }
    if (postAuthRedirect?.startsWith("/invite/")) {
      return NextResponse.redirect(new URL(postAuthRedirect, request.url));
    }

    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Keep helper referenced for path checks; credits gate session claims, not page routes.
  void isFreeTierAllowedPath;

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)",
  ],
};
