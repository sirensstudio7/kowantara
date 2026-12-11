import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "kowantara_session";

function getSecretKey(): Uint8Array {
  const envSecret = process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!envSecret || envSecret.length < 32) {
      throw new Error(
        "AUTH_SECRET must be set to at least 32 characters in production."
      );
    }
    return new TextEncoder().encode(envSecret);
  }
  const secret =
    envSecret || "kowantara-news-dev-secret-change-in-production-32chars-min";
  return new TextEncoder().encode(secret);
}

async function isAuthenticated(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, getSecretKey());
    return true;
  } catch {
    return false;
  }
}

function isAdminSubdomain(request: NextRequest): boolean {
  const rawHost = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const isLoopback = rawHost === "127.0.0.1" || rawHost === "localhost" || rawHost === "";
  const forwardedHost = (request.headers.get("x-forwarded-host") || "")
    .split(":")[0]
    .toLowerCase();

  // Only honor x-forwarded-host on loopback/local proxy or when explicitly trusted
  const effectiveHost =
    (isLoopback || process.env.TRUST_PROXY_HOST === "true") && forwardedHost
      ? forwardedHost
      : rawHost;

  const configuredAdminHost = (
    process.env.ADMIN_HOSTNAME || "admin.localhost"
  )
    .split(":")[0]
    .toLowerCase();

  if (effectiveHost === configuredAdminHost) {
    return true;
  }

  // Allow any admin.* convenience host only outside production
  if (process.env.NODE_ENV !== "production" && effectiveHost.startsWith("admin.")) {
    return true;
  }

  return false;
}

const SKIP_REDIRECT_PREFIXES = [
  "/_next",
  "/api",
  "/admin",
  "/uploads",
  "/favicon",
  "/sitemap.xml",
  "/news-sitemap.xml",
  "/robots.txt",
  "/rss.xml",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const onAdminHost = isAdminSubdomain(request);

  // ==========================================================
  // A. ADMIN SUBDOMAIN (e.g. admin.localhost:4949 / admin.kowantaranews.com)
  // ==========================================================
  if (onAdminHost) {
    // Allow static uploads & auth APIs
    if (pathname.startsWith("/uploads") || pathname.startsWith("/api/auth")) {
      return NextResponse.next();
    }

    // Protect /api/admin/*
    if (pathname.startsWith("/api/admin")) {
      const authed = await isAuthenticated(request);
      if (!authed) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      return NextResponse.next();
    }

    // Allow other API routes if needed
    if (pathname.startsWith("/api/")) {
      return NextResponse.next();
    }

    const authed = await isAuthenticated(request);

    // Root on admin subdomain -> redirect straight to /admin or /admin/login
    if (pathname === "/") {
      const dest = authed ? "/admin" : "/admin/login";
      return NextResponse.redirect(new URL(dest, request.url));
    }

    // /admin/login
    if (pathname === "/admin/login") {
      if (authed) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      const res = NextResponse.next();
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return res;
    }

    // /admin/* protected pages
    if (pathname.startsWith("/admin")) {
      if (!authed) {
        const loginUrl = new URL("/admin/login", request.url);
        loginUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(loginUrl);
      }
      const res = NextResponse.next();
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return res;
    }

    // Any non-admin path on admin subdomain -> redirect to /admin
    return NextResponse.redirect(
      new URL(authed ? "/admin" : "/admin/login", request.url)
    );
  }

  // ==========================================================
  // B. PUBLIC LANDING DOMAIN (e.g. localhost:4949 / kowantaranews.com)
  // ==========================================================
  // Hide /admin and /api/admin completely on public domain (404)
  if (pathname.startsWith("/api/admin")) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), {
      status: 404,
    });
  }

  // Check 301/302 Redirect Manager for public routes
  if (
    pathname !== "/" &&
    !SKIP_REDIRECT_PREFIXES.some((p) => pathname.startsWith(p)) &&
    !pathname.includes(".")
  ) {
    try {
      const checkUrl = new URL("/api/internal/redirect-match", request.url);
      checkUrl.searchParams.set("path", pathname);
      const res = await fetch(checkUrl, {
        headers: { "x-internal-redirect-check": "1" },
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          matched?: boolean;
          toPath?: string;
          status?: number;
        };
        if (data.matched && data.toPath) {
          const dest = data.toPath.startsWith("http")
            ? data.toPath
            : new URL(data.toPath, request.url);
          return NextResponse.redirect(dest, data.status === 302 ? 302 : 301);
        }
      }
    } catch {
      // Never block public traffic if redirect check fails
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
