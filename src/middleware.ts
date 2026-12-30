import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, publicEnv } from "@/lib/env/public";
import { getSupabaseCookieOptions, getVerifiedClaims, type SessionScope } from "@/lib/supabase/server";

function resolveBackendOrigin(): URL | null {
  const raw = process.env.BACKEND_URL?.trim();
  if (!raw) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(withScheme);
  } catch {
    return null;
  }
}

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  "set-cookie",
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "connection",
  "keep-alive",
]);

/**
 * Forward /api/* requests from the Vercel frontend to Render (BACKEND_URL) with a
 * fresh Host header and self-loop guards, avoiding CDN rewrite Host clashes.
 */
async function maybeProxyApiRequest(request: NextRequest): Promise<NextResponse | null> {
  const targetOrigin = resolveBackendOrigin();
  if (!targetOrigin) return null;

  // Prevent proxy loops if BACKEND_URL ever matches the current host or hops back.
  if (targetOrigin.host.toLowerCase() === request.nextUrl.host.toLowerCase()) {
    return null;
  }
  const hopCount = Number(request.headers.get("x-proxy-hop") ?? "0");
  if (!Number.isFinite(hopCount) || hopCount >= 2) {
    return NextResponse.json(
      { error: "API proxy loop detected. Check BACKEND_URL configuration." },
      { status: 508 }
    );
  }

  const targetUrl = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, targetOrigin);
  const upstreamHeaders = new Headers(request.headers);
  upstreamHeaders.delete("host");
  upstreamHeaders.delete("connection");
  upstreamHeaders.delete("keep-alive");
  upstreamHeaders.delete("content-length");
  upstreamHeaders.delete("accept-encoding");
  upstreamHeaders.set("x-proxy-hop", String(hopCount + 1));

  const method = request.method.toUpperCase();
  let body: ArrayBuffer | undefined;
  if (method !== "GET" && method !== "HEAD" && request.body) {
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > 0) {
      body = buffer;
    }
  }

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: upstreamHeaders,
      body,
      redirect: "manual",
    });

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!HOP_BY_HOP_RESPONSE_HEADERS.has(key.toLowerCase())) {
        responseHeaders.append(key, value);
      }
    });

    const setCookies =
      typeof upstream.headers.getSetCookie === "function"
        ? upstream.headers.getSetCookie()
        : [];
    if (setCookies.length === 0) {
      const fallbackSetCookie = upstream.headers.get("set-cookie");
      if (fallbackSetCookie) {
        responseHeaders.append("set-cookie", fallbackSetCookie.replace(/;\s*domain=[^;]+/gi, ""));
      }
    } else {
      for (const cookie of setCookies) {
        responseHeaders.append("set-cookie", cookie.replace(/;\s*domain=[^;]+/gi, ""));
      }
    }

    const contentType = upstream.headers.get("content-type") ?? "";
    if (!upstream.ok && !contentType.includes("application/json")) {
      return NextResponse.json(
        {
          error: `Backend returned HTTP ${upstream.status}. Render may still be deploying or waking up — please wait 20–30 seconds and try again.`,
        },
        { status: upstream.status, headers: { "Cache-Control": "no-store" } },
      );
    }

    return new NextResponse(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { error: "Backend server is waking up or unreachable. Please wait 20-30 seconds and try again." },
      { status: 502 }
    );
  }
}

/**
 * Layer 1 of the two-level admin protection: keeps unauthenticated and
 * non-admin users away from /admin/*, and refreshes the Supabase session cookie.
 *
 * This is a UX gate only. Every route handler and every database function
 * re-checks admin rights independently  see src/lib/auth.ts.
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    const proxied = await maybeProxyApiRequest(request);
    return proxied ?? NextResponse.next();
  }
  if (pathname === "/app/admin" || pathname.startsWith("/app/admin/")) {
    const fixedPath = pathname.slice("/app".length);
    return NextResponse.redirect(new URL(`${fixedPath}${request.nextUrl.search}`, request.url));
  }
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  const isUserArea = pathname === "/app" || pathname.startsWith("/app/");
  const isUserAuthPage =
    pathname === "/app/login" ||
    pathname === "/app/register" ||
    pathname === "/app/forgot-password";

  if (!isSupabaseConfigured) {
    if (isAdminArea) {
      return NextResponse.redirect(new URL("/login?setup=1", request.url));
    }
    if (isUserArea) {
      return NextResponse.redirect(new URL("/app/login?setup=1", request.url));
    }
    return NextResponse.next();
  }

  if (!isAdminArea && pathname !== "/login" && !isUserArea) {
    return NextResponse.next();
  }

  const sessionScope: SessionScope = isAdminArea || pathname === "/login" ? "admin" : "user";

  let response = NextResponse.next({ request });
  let sessionCookies: { name: string; value: string; options?: Record<string, unknown> }[] = [];

  const withCookies = (target: NextResponse) => {
    for (const cookie of sessionCookies) {
      target.cookies.set(cookie.name, cookie.value, cookie.options);
    }
    return target;
  };

  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookieOptions: getSupabaseCookieOptions(sessionScope),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) => {
        sessionCookies = cookiesToSet.map(({ name, value, options }) => ({
          name,
          value,
          options: options as Record<string, unknown> | undefined,
        }));
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        withCookies(response);
      },
    },
  });

  // Identity is verified against the project's signing keys locally rather than
  // by calling the Auth server on every request. getSession() inside the helper
  // still runs first, which is what refreshes an expiring session and pushes the
  // new cookies onto the response below.
  const claims = await getVerifiedClaims(supabase);
  const user = claims ? { id: claims.userId } : null;

  if (isAdminArea) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return withCookies(NextResponse.redirect(loginUrl));
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role !== "admin") {
      return withCookies(NextResponse.redirect(new URL("/login?denied=1", request.url)));
    }
  }

  if (pathname === "/login" && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role === "admin") {
      return withCookies(NextResponse.redirect(new URL("/admin", request.url)));
    }
  }

  // The user panel. Same idea as the admin gate: this keeps people out of the
  // wrong area and refreshes the session cookie, while every route handler and
  // every SECURITY DEFINER function re-checks authorization independently.
  if (isUserArea) {
    if (!user && !isUserAuthPage) {
      const loginUrl = new URL("/app/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return withCookies(NextResponse.redirect(loginUrl));
    }

    if (user && isUserAuthPage) {
      return withCookies(NextResponse.redirect(new URL("/app", request.url)));
    }
  }

  return withCookies(response);
}

export const config = {
  matcher: [
    // Everything except Next internals and static assets. API routes bypass the
    // Supabase gate above and are proxied to BACKEND_URL when configured.
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
