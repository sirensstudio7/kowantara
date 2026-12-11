import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "../../middleware";
import { signSessionToken, SESSION_COOKIE_NAME } from "../auth";

function makeRequest(url: string, host: string, cookie?: string): NextRequest {
  const headers = new Headers({ host });
  if (cookie) headers.set("cookie", cookie);
  return new NextRequest(url, { headers });
}

describe("9. Subdomain Separation & Auth Middleware", () => {
  it("returns 404 for /admin and /api/admin on the public landing domain", async () => {
    const adminPageRes = await middleware(
      makeRequest("http://localhost:4949/admin", "localhost:4949")
    );
    expect(adminPageRes.status).toBe(404);

    const adminSubPageRes = await middleware(
      makeRequest("http://kowantaranews.com/admin/articles", "kowantaranews.com")
    );
    expect(adminSubPageRes.status).toBe(404);

    const adminApiRes = await middleware(
      makeRequest("http://kowantaranews.com/api/admin/videos", "kowantaranews.com")
    );
    expect(adminApiRes.status).toBe(404);
  });

  it("allows public homepage on the public domain", async () => {
    const res = await middleware(
      makeRequest("http://localhost:4949/", "localhost:4949")
    );
    expect(res.status).toBe(200);
  });

  it("redirects unauthenticated requests on admin subdomain to /admin/login and blocks /api/admin with 401", async () => {
    const rootRes = await middleware(
      makeRequest("http://admin.localhost:4949/", "admin.localhost:4949")
    );
    expect(rootRes.status).toBe(307);
    expect(rootRes.headers.get("location")).toContain("/admin/login");

    const videosRes = await middleware(
      makeRequest("http://admin.localhost:4949/admin/videos", "admin.localhost:4949")
    );
    expect(videosRes.status).toBe(307);
    expect(videosRes.headers.get("location")).toContain(
      "/admin/login?next=%2Fadmin%2Fvideos"
    );

    const apiRes = await middleware(
      makeRequest(
        "http://admin.localhost:4949/api/admin/videos",
        "admin.localhost:4949"
      )
    );
    expect(apiRes.status).toBe(401);
  });

  it("allows authenticated admin requests on admin subdomain and attaches X-Robots-Tag noindex", async () => {
    const token = await signSessionToken({
      sub: "admin-1",
      email: "admin@kowantaranews.com",
      name: "Redaksi Kowantara",
    });
    const cookie = `${SESSION_COOKIE_NAME}=${token}`;

    const rootRes = await middleware(
      makeRequest("http://admin.localhost:4949/", "admin.localhost:4949", cookie)
    );
    expect(rootRes.status).toBe(307);
    expect(rootRes.headers.get("location")).toMatch(/\/admin$/);

    const dashRes = await middleware(
      makeRequest(
        "http://admin.localhost:4949/admin",
        "admin.localhost:4949",
        cookie
      )
    );
    expect(dashRes.status).toBe(200);
    expect(dashRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    const loginRes = await middleware(
      makeRequest(
        "http://admin.localhost:4949/admin/login",
        "admin.localhost:4949",
        cookie
      )
    );
    expect(loginRes.status).toBe(307);
    expect(loginRes.headers.get("location")).toMatch(/\/admin$/);

    const apiRes = await middleware(
      makeRequest(
        "http://admin.localhost:4949/api/admin/videos",
        "admin.localhost:4949",
        cookie
      )
    );
    expect(apiRes.status).toBe(200);
  });
});
