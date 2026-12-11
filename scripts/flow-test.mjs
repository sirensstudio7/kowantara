/**
 * End-to-End Flow Test Suite for Kowantara News
 * Tests all public & admin flows against http://localhost:4949 (and Host: admin.localhost:4949).
 */

const PORT = process.env.PORT || "4949";
const BASE = `http://127.0.0.1:${PORT}`;
const PUBLIC_HOST = `localhost:${PORT}`;
const ADMIN_HOST = `admin.localhost:${PORT}`;

let passed = 0;
let failed = 0;

async function step(name, fn) {
  try {
    const detail = await fn();
    passed++;
    console.log(`✓ PASS  ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    failed++;
    console.error(`✗ FAIL  ${name} — ${err.message}`);
  }
}

async function req(path, { host = PUBLIC_HOST, method = "GET", headers = {}, body, redirect = "manual" } = {}) {
  return fetch(`${BASE}${path}`, {
    method,
    headers: {
      "x-forwarded-host": host,
      ...headers,
    },
    body,
    redirect,
  });
}

async function waitForServer() {
  for (let i = 0; i < 20; i++) {
    try {
      const r = await req("/robots.txt");
      if (r.status === 200) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server not reachable on ${BASE}`);
}

async function main() {
  console.log(`\nRunning Kowantara News E2E Flow Tests against ${BASE} (Public: ${PUBLIC_HOST} | Admin: ${ADMIN_HOST})...\n`);
  await waitForServer();

  // =========================================================================
  // 1. PUBLIC SITE & SUBDOMAIN ISOLATION FLOW
  // =========================================================================
  let firstArticlePath = "";

  await step("Public Homepage / renders Gazeta sections & hides CMS link", async () => {
    const res = await req("/");
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    for (const marker of ["Kowantara", "Pilihan Redaksi", "Berita Terpopuler", "Indeks Kowantara", "Video Pilihan", "NewsMediaOrganization"]) {
      if (!html.includes(marker)) throw new Error(`Missing "${marker}"`);
    }
    if (html.includes('href="/admin"')) throw new Error("Public footer still links to /admin");
    const m = html.match(/href="(\/berita\/[^"]+)"/);
    if (!m) throw new Error("No /berita/ link found");
    firstArticlePath = m[1];
    return `HTTP 200, lead=${firstArticlePath}`;
  });

  await step("Public Domain blocks /admin and /api/admin with 404", async () => {
    const r1 = await req("/admin");
    const r2 = await req("/admin/videos");
    const r3 = await req("/api/admin/articles");
    if (r1.status !== 404 || r2.status !== 404 || r3.status !== 404) {
      throw new Error(`Expected 404/404/404, got ${r1.status}/${r2.status}/${r3.status}`);
    }
    return "404 on /admin, /admin/videos, /api/admin/articles";
  });

  await step("Public Article Detail /berita/[slug] has JSON-LD, no top ads, no Baca juga clutter", async () => {
    const res = await req(firstArticlePath);
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    if (!html.includes('"@type":"NewsArticle"')) throw new Error("Missing NewsArticle JSON-LD");
    if (!html.includes('"@type":"BreadcrumbList"')) throw new Error("Missing BreadcrumbList JSON-LD");
    if (html.includes('data-ad-position="HEADER_LEADERBOARD"')) throw new Error("Unexpected HEADER_LEADERBOARD on article");
    if (html.includes('data-ad-position="ARTICLE_TOP"')) throw new Error("Unexpected ARTICLE_TOP on article");
    if (!html.includes('data-ad-position="ARTICLE_BOTTOM"')) throw new Error("Missing ARTICLE_BOTTOM on article");
    if (/Baca\s+juga\s*:/i.test(html)) throw new Error("Found leftover inline Baca juga text");
    return "HTTP 200, clean reader + bottom ad only";
  });

  await step("Public Archives (/rubrik/ekonomi, /indeks, /video, /cari) render cleanly", async () => {
    const rubrik = await req("/rubrik/ekonomi");
    const rubrikHtml = await rubrik.text();
    if (rubrik.status !== 200) throw new Error(`/rubrik/ekonomi HTTP ${rubrik.status}`);
    if (rubrikHtml.includes('data-ad-position="HEADER_LEADERBOARD"')) {
      throw new Error("Double ad on /rubrik/ekonomi");
    }

    const indeks = await req("/indeks");
    const video = await req("/video");
    const search = await req("/cari?q=beras");
    if (indeks.status !== 200 || video.status !== 200 || search.status !== 200) {
      throw new Error(`Statuses: indeks=${indeks.status}, video=${video.status}, cari=${search.status}`);
    }
    return "all 200 OK, single ad on rubrik";
  });

  // =========================================================================
  // 2. SEO FEEDS FLOW
  // =========================================================================
  await step("SEO Feeds (/sitemap.xml, /news-sitemap.xml, /robots.txt, /rss.xml)", async () => {
    const [sm, nsm, rb, rss] = await Promise.all([
      req("/sitemap.xml"),
      req("/news-sitemap.xml"),
      req("/robots.txt"),
      req("/rss.xml"),
    ]);
    const smXml = await sm.text();
    const nsmXml = await nsm.text();
    const rbTxt = await rb.text();
    const rssXml = await rss.text();

    if (sm.status !== 200 || !smXml.includes("/video")) throw new Error("Invalid sitemap.xml");
    if (nsm.status !== 200 || !nsmXml.includes("sitemap-news/0.9")) throw new Error("Invalid news-sitemap.xml");
    if (rb.status !== 200 || !rbTxt.includes("Sitemap:")) throw new Error("Invalid robots.txt");
    if (rss.status !== 200 || !rssXml.includes("<rss version=\"2.0\"")) throw new Error("Invalid rss.xml");
    return "all 4 SEO feeds valid";
  });

  // =========================================================================
  // 3. ADMIN SUBDOMAIN AUTH FLOW
  // =========================================================================
  let sessionCookie = "";

  await step("Admin Subdomain redirects unauthenticated / -> /admin/login & returns 401 on API", async () => {
    const rootRes = await req("/", { host: ADMIN_HOST });
    if (rootRes.status !== 307 || !(rootRes.headers.get("location") || "").includes("/admin/login")) {
      throw new Error(`Expected 307 -> /admin/login, got ${rootRes.status}`);
    }
    const apiRes = await req("/api/admin/videos", { host: ADMIN_HOST });
    if (apiRes.status !== 401) throw new Error(`Expected 401, got ${apiRes.status}`);
    return "307 login redirect + 401 API guard";
  });

  await step("Admin Login + Authenticated /admin Dashboard (with X-Robots-Tag noindex)", async () => {
    const loginRes = await req("/api/auth/login", {
      host: ADMIN_HOST,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: process.env.ADMIN_EMAIL || "admin@kowantaranews.com",
        password: process.env.ADMIN_PASSWORD || "kowantara2026",
      }),
    });
    if (loginRes.status !== 200) throw new Error(`Login HTTP ${loginRes.status}`);
    const setCookie = loginRes.headers.get("set-cookie") || "";
    sessionCookie = setCookie.split(";")[0];
    if (!sessionCookie.startsWith("kowantara_session=")) throw new Error("Missing session cookie");

    const dashRes = await req("/admin", {
      host: ADMIN_HOST,
      headers: { Cookie: sessionCookie },
    });
    if (dashRes.status !== 200) throw new Error(`Dashboard HTTP ${dashRes.status}`);
    const robotsHeader = dashRes.headers.get("x-robots-tag");
    if (robotsHeader !== "noindex, nofollow") {
      throw new Error(`Expected X-Robots-Tag noindex, nofollow, got ${robotsHeader}`);
    }
    const html = await dashRes.text();
    if (!html.includes("Video YouTube") || !html.includes("Iklan")) {
      throw new Error("Dashboard missing Video YouTube or Iklan features");
    }
    return "Login OK, Dashboard 200 + noindex header";
  });

  // =========================================================================
  // 4. ARTICLE CRUD + AUTO-301 REDIRECT ON SLUG CHANGE FLOW
  // =========================================================================
  await step("Article CRUD + Live Public Render + Auto 301 Redirect on Slug Change", async () => {
    const [catsRes, authRes] = await Promise.all([
      req("/api/admin/categories", { host: ADMIN_HOST, headers: { Cookie: sessionCookie } }),
      req("/api/admin/authors", { host: ADMIN_HOST, headers: { Cookie: sessionCookie } }),
    ]);
    const categoryId = (await catsRes.json()).categories[0].id;
    const authorId = (await authRes.json()).authors[0].id;

    const suffix = Date.now().toString(36);
    const slugV1 = `flow-test-article-${suffix}`;
    const slugV2 = `flow-test-article-renamed-${suffix}`;

    const createRes = await req("/api/admin/articles", {
      host: ADMIN_HOST,
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: sessionCookie },
      body: JSON.stringify({
        title: `Uji Alur Berita ${suffix}`,
        slug: slugV1,
        excerpt: "Ringkasan uji alur end-to-end Kowantara News.",
        contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Isi berita uji." }] }] },
        contentHtml: "<p>Isi berita uji end-to-end.</p>",
        status: "PUBLISHED",
        categoryId,
        authorId,
        metaTitle: `SEO Uji ${suffix}`,
      }),
    });
    if (createRes.status !== 201) throw new Error(`Create article HTTP ${createRes.status}`);
    const articleId = (await createRes.json()).article.id;

    try {
      // Verify Admin Draft/Article Preview page
      const prevRes = await req(`/admin/articles/${articleId}/preview`, {
        host: ADMIN_HOST,
        headers: { Cookie: sessionCookie },
      });
      if (prevRes.status !== 200) throw new Error(`Preview page HTTP ${prevRes.status}`);
      const prevHtml = await prevRes.text();
      if (!prevHtml.includes("MODE PRATINJAU")) throw new Error("Missing preview banner");

      const live1 = await req(`/berita/${slugV1}`);
      if (live1.status !== 200) throw new Error(`Live article HTTP ${live1.status}`);
      const liveHtml = await live1.text();
      if (!liveHtml.includes(`SEO Uji ${suffix}`)) throw new Error("Custom SEO metaTitle not rendered");

      // Increment view counter via public API
      const viewRes = await req(`/api/articles/${slugV1}/view`, { method: "POST" });
      if (viewRes.status !== 200) throw new Error(`View API HTTP ${viewRes.status}`);
      const viewData = await viewRes.json();
      if (viewData.viewCount !== 1) throw new Error(`Expected viewCount=1, got ${viewData.viewCount}`);

      // Rename slug -> should auto-create 301 redirect
      const patchRes = await req(`/api/admin/articles/${articleId}`, {
        host: ADMIN_HOST,
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: sessionCookie },
        body: JSON.stringify({ slug: slugV2, createRedirectOnSlugChange: true }),
      });
      if (patchRes.status !== 200) throw new Error(`Patch slug HTTP ${patchRes.status}`);

      const redirRes = await req(`/berita/${slugV1}`);
      if (redirRes.status !== 301) throw new Error(`Expected 301 for old slug, got ${redirRes.status}`);
      if (!(redirRes.headers.get("location") || "").includes(`/berita/${slugV2}`)) {
        throw new Error(`Unexpected redirect target: ${redirRes.headers.get("location")}`);
      }
      return `created -> rendered -> renamed -> 301 verified`;
    } finally {
      // Clean up test article & auto-created redirect
      await req(`/api/admin/articles/${articleId}`, {
        host: ADMIN_HOST,
        method: "DELETE",
        headers: { Cookie: sessionCookie },
      });
      const reds = await (await req("/api/admin/redirects", { host: ADMIN_HOST, headers: { Cookie: sessionCookie } })).json();
      const testRed = reds.redirects?.find((r) => r.fromPath === `/berita/${slugV1}`);
      if (testRed) {
        await req(`/api/admin/redirects/${testRed.id}`, {
          host: ADMIN_HOST,
          method: "DELETE",
          headers: { Cookie: sessionCookie },
        });
      }
    }
  });

  // =========================================================================
  // 5. YOUTUBE VIDEO CRUD + PUBLIC RENDER FLOW
  // =========================================================================
  await step("YouTube Video CRUD + Live Render on /video", async () => {
    const title = `Liputan Uji Video ${Date.now().toString(36)}`;
    const createRes = await req("/api/admin/videos", {
      host: ADMIN_HOST,
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: sessionCookie },
      body: JSON.stringify({
        title,
        youtubeUrl: "https://youtu.be/dQw4w9WgXcQ",
        categoryLabel: "Kowantara TV",
        duration: "03:32",
        description: "Deskripsi uji video YouTube.",
        isFeatured: true,
        isPublished: true,
      }),
    });
    if (createRes.status !== 201) throw new Error(`Create video HTTP ${createRes.status}`);
    const video = (await createRes.json()).video;
    if (video.youtubeId !== "dQw4w9WgXcQ") throw new Error(`Wrong youtubeId: ${video.youtubeId}`);

    try {
      const pubRes = await req("/video");
      if (pubRes.status !== 200) throw new Error(`/video HTTP ${pubRes.status}`);
      const html = await pubRes.text();
      if (!html.includes(title)) throw new Error("Created video not shown on /video");
      return `created (ID=${video.youtubeId}) -> live on /video -> cleaned up`;
    } finally {
      await req(`/api/admin/videos/${video.id}`, {
        host: ADMIN_HOST,
        method: "DELETE",
        headers: { Cookie: sessionCookie },
      });
    }
  });

  // =========================================================================
  // 6. AD BANNER CRUD + CLICK TRACKING FLOW
  // =========================================================================
  await step("Ad Banner CRUD + Public Click Redirect & Counter", async () => {
    const createRes = await req("/api/admin/ads", {
      host: ADMIN_HOST,
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: sessionCookie },
      body: JSON.stringify({
        name: "Sponsor Uji Flow",
        position: "HOME_MID_BANNER",
        format: "IMAGE_BANNER",
        imageUrl: "/uploads/test-banner.webp",
        targetUrl: "https://kowantaranews.com/iklan",
        altText: "Banner Sponsor Uji",
        isActive: true,
      }),
    });
    if (createRes.status !== 201) throw new Error(`Create ad HTTP ${createRes.status}`);
    const ad = (await createRes.json()).ad;

    try {
      const impRes = await req(`/api/ads/${ad.id}/impression`, { method: "POST" });
      if (impRes.status !== 200) throw new Error(`Impression API HTTP ${impRes.status}`);
      const impData = await impRes.json();
      if (impData.impressions !== 1) throw new Error(`Expected impressions=1, got ${impData.impressions}`);

      const clickRes = await req(`/api/ads/${ad.id}/click`);
      if (clickRes.status !== 302) throw new Error(`Click redirect HTTP ${clickRes.status}`);
      if (clickRes.headers.get("location") !== "https://kowantaranews.com/iklan") {
        throw new Error(`Wrong click location: ${clickRes.headers.get("location")}`);
      }
      return `created -> impression=1 -> 302 click tracked -> cleaned up`;
    } finally {
      await req(`/api/admin/ads/${ad.id}`, {
        host: ADMIN_HOST,
        method: "DELETE",
        headers: { Cookie: sessionCookie },
      });
    }
  });

  // =========================================================================
  // 7. NEWSLETTER SUBSCRIBE + ADMIN CSV EXPORT FLOW
  // =========================================================================
  await step("Newsletter Subscribe + Admin CSV Export", async () => {
    const testEmail = `flow-${Date.now().toString(36)}@example.com`;
    const subRes = await req("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, name: "Pembaca Flow" }),
    });
    if (subRes.status !== 200) throw new Error(`Subscribe HTTP ${subRes.status}`);

    const csvRes = await req("/api/admin/subscribers?format=csv", {
      host: ADMIN_HOST,
      headers: { Cookie: sessionCookie },
    });
    if (csvRes.status !== 200) throw new Error(`CSV export HTTP ${csvRes.status}`);
    const csv = await csvRes.text();
    if (!csv.includes(testEmail)) throw new Error("Subscriber missing in CSV export");

    // Clean up
    const listRes = await req("/api/admin/subscribers", {
      host: ADMIN_HOST,
      headers: { Cookie: sessionCookie },
    });
    const list = await listRes.json();
    const row = list.subscribers?.find((s) => s.email === testEmail);
    if (row) {
      await req(`/api/admin/subscribers?id=${row.id}`, {
        host: ADMIN_HOST,
        method: "DELETE",
        headers: { Cookie: sessionCookie },
      });
    }
    return "subscribed -> exported CSV -> cleaned up";
  });

  // =========================================================================
  // 8. CONTACT FORM (/kontak-kami) + ADMIN INBOX FLOW
  // =========================================================================
  await step("Contact Form (/kontak-kami) + Admin Messages Inbox", async () => {
    const pageRes = await req("/kontak-kami");
    if (pageRes.status !== 200) throw new Error(`/kontak-kami HTTP ${pageRes.status}`);
    const pageHtml = await pageRes.text();
    if (!pageHtml.includes("Kirim Pesan ke Redaksi")) {
      throw new Error("ContactForm missing on /kontak-kami");
    }

    const submitRes = await req("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Pembaca Uji",
        email: "pembaca-uji@example.com",
        subject: "Uji Formulir Kontak",
        message: "Ini adalah pesan uji otomatis untuk memastikan formulir kontak berfungsi.",
      }),
    });
    if (submitRes.status !== 201) throw new Error(`Contact POST HTTP ${submitRes.status}`);
    const msgId = (await submitRes.json()).id;

    try {
      const inboxRes = await req("/api/admin/messages", {
        host: ADMIN_HOST,
        headers: { Cookie: sessionCookie },
      });
      if (inboxRes.status !== 200) throw new Error(`Inbox GET HTTP ${inboxRes.status}`);
      const inbox = await inboxRes.json();
      if (!inbox.messages?.some((m) => m.id === msgId)) {
        throw new Error("Submitted contact message missing from Admin Inbox");
      }
      const markRes = await req(`/api/admin/messages/${msgId}`, {
        host: ADMIN_HOST,
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: sessionCookie },
        body: JSON.stringify({ isRead: true }),
      });
      if (markRes.status !== 200) throw new Error(`Mark read HTTP ${markRes.status}`);
      return "form rendered -> submitted -> verified in inbox -> marked read -> cleaned up";
    } finally {
      await req(`/api/admin/messages/${msgId}`, {
        host: ADMIN_HOST,
        method: "DELETE",
        headers: { Cookie: sessionCookie },
      });
    }
  });

  console.log(`\n=== Flow Test Summary: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Flow test runner failed:", err);
  process.exit(1);
});
