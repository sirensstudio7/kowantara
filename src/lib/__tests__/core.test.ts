import { describe, it, expect } from "vitest";
import { analyzeArticleSeo } from "../seo-analyzer";
import {
  applyTitleTemplate,
  resolveAbsoluteUrl,
  buildNewsMediaOrgJsonLd,
  buildWebsiteSearchJsonLd,
  buildNewsArticleJsonLd,
  buildBreadcrumbJsonLd,
  safeJsonLd,
  isValidGaMeasurementId,
  DEFAULT_SITE_SETTINGS,
} from "../seo";
import { checkRateLimit, resetRateLimitsForTest } from "../rate-limit";
import {
  calculateReadingStats,
  stripHtmlToText,
  formatIndonesianDate,
  formatViewCount,
} from "../reading-time";
import { makeSlug, normalizeRedirectPath } from "../slug";
import { sanitizeEditorialHtml } from "../sanitize";
import {
  splitArticleHtmlAtMidpoint,
  splitArticleHtmlIntoSegments,
} from "../article-html";
import {
  decodeHtmlEntities,
  stripInlineBacaJuga,
  htmlToSimpleTiptapJson,
} from "../wp-importer";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  getSessionCookieOptions,
} from "../auth";
import {
  extractYouTubeId,
  getYouTubeThumbnailUrl,
  getYouTubeEmbedUrl,
} from "../youtube";
import { AD_POSITIONS } from "../ads";

describe("1. SEO Analyzer", () => {
  it("scores a well-optimized Indonesian news article >= 90 (Baik)", () => {
    const body =
      "<p>Program sertifikasi halal warteg terus dipercepat oleh Kowantara di seluruh Indonesia. " +
      "Langkah ini membantu pelaku UMKM kuliner menjaga kepercayaan pelanggan dan meningkatkan standar mutu pangan rakyat.</p>" +
      "<h2>Manfaat Sertifikasi Halal bagi Pengusaha Warteg</h2>" +
      "<p>" +
      "Pengusaha warung makan rakyat mendapatkan pendampingan gratis melalui jaringan koperasi. ".repeat(
        35
      ) +
      "</p>";

    const result = analyzeArticleSeo({
      title: "Kowantara Percepat Program Sertifikasi Halal Warteg Nasional",
      metaTitle: "Kowantara Percepat Program Sertifikasi Halal Warteg 2026",
      metaDescription:
        "Program sertifikasi halal warteg didorong oleh Kowantara agar ribuan pelaku usaha mikro kuliner semakin dipercaya konsumen di seluruh Indonesia.",
      slug: "kowantara-percepat-sertifikasi-halal-warteg-2026",
      focusKeyword: "sertifikasi halal warteg",
      contentHtml: body,
      coverImageUrl: "/uploads/2026/12/sample.webp",
      coverAlt: "Suasana warung tegal modern anggota Kowantara di Jakarta",
    });

    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.grade).toBe("Baik");
    expect(result.checks.every((c) => c.status === "pass")).toBe(true);
  });

  it("flags missing metadata, missing cover alt, and short content", () => {
    const result = analyzeArticleSeo({
      title: "Short",
      slug: "short",
      contentHtml: "<p>Terlalu singkat.</p>",
    });

    expect(result.score).toBeLessThan(55);
    expect(result.grade).toBe("Perlu Perbaikan");
    expect(result.checks.some((c) => c.id === "cover-alt" && c.status === "fail")).toBe(
      true
    );
  });
});

describe("2. SEO Metadata & JSON-LD Builders", () => {
  it("applies title templates and resolves relative/absolute URLs", () => {
    expect(applyTitleTemplate("Ekonomi", "%s | Kowantara News")).toBe(
      "Ekonomi | Kowantara News"
    );
    expect(applyTitleTemplate("Ekonomi", "Kowantara News")).toBe(
      "Ekonomi | Kowantara News"
    );
    expect(resolveAbsoluteUrl("/uploads/a.webp", "https://kowantaranews.com")).toBe(
      "https://kowantaranews.com/uploads/a.webp"
    );
    expect(
      resolveAbsoluteUrl("https://cdn.example.com/img.webp", "https://kowantaranews.com")
    ).toBe("https://cdn.example.com/img.webp");
    expect(resolveAbsoluteUrl(null, "https://kowantaranews.com")).toBeUndefined();
  });

  it("builds valid NewsMediaOrganization, WebSite, NewsArticle, and BreadcrumbList JSON-LD", () => {
    const org = buildNewsMediaOrgJsonLd(DEFAULT_SITE_SETTINGS);
    expect(org["@type"]).toBe("NewsMediaOrganization");
    expect(org.name).toBe("Kowantara News");

    const site = buildWebsiteSearchJsonLd(DEFAULT_SITE_SETTINGS);
    expect(site["@type"]).toBe("WebSite");
    expect(site.potentialAction.target.urlTemplate).toContain("/cari?q=");

    const articleLd = buildNewsArticleJsonLd({
      settings: DEFAULT_SITE_SETTINGS,
      title: "Berita Uji",
      description: "Ringkasan berita uji",
      slug: "berita-uji",
      publishedAt: "2026-12-03T10:00:00Z",
      updatedAt: "2026-12-03T11:00:00Z",
      authorName: "Ir. Mukroni",
      authorSlug: "mukroni",
      categoryName: "Nasional",
      imageUrl: "/uploads/test.webp",
      keywords: ["warteg", "nasional"],
      wordCount: 450,
    });
    expect(articleLd["@type"]).toBe("NewsArticle");
    expect(articleLd.inLanguage).toBe("id-ID");
    expect(articleLd.author.name).toBe("Ir. Mukroni");
    expect(articleLd.wordCount).toBe(450);

    const crumbs = buildBreadcrumbJsonLd("https://kowantaranews.com", [
      { name: "Beranda", path: "/" },
      { name: "Nasional", path: "/rubrik/nasional" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement).toHaveLength(2);
    expect(crumbs.itemListElement[1].position).toBe(2);
  });
});

describe("3. Slug, Redirects, Reading Time & Indonesian Dates", () => {
  it("creates clean SEO slugs and normalized redirect paths", () => {
    expect(makeSlug("Kowantara Dorong UMKM Warteg Naik Kelas!")).toBe(
      "kowantara-dorong-umkm-warteg-naik-kelas"
    );
    expect(makeSlug("", "fallback")).toContain("fallback-");
    expect(normalizeRedirectPath("Berita-Lama-WP/")).toBe("/berita-lama-wp");
    expect(normalizeRedirectPath("/")).toBe("/");
  });

  it("strips HTML, computes reading time, and formats Indonesian dates", () => {
    const html = "<script>evil()</script><p>Halo <strong>dunia</strong> &amp; pagi</p>";
    expect(stripHtmlToText(html)).toBe("Halo dunia & pagi");

    const stats = calculateReadingStats(`<p>${"kata ".repeat(420)}</p>`);
    expect(stats.wordCount).toBe(420);
    expect(stats.readingTimeMin).toBe(2);

    const shortDate = formatIndonesianDate("2026-12-03T05:00:00Z", "short");
    const fullDate = formatIndonesianDate("2026-12-03T05:00:00Z", "full");
    expect(shortDate).toContain("2026");
    expect(fullDate).toContain("Desember");
    expect(formatIndonesianDate(null)).toBe("");

    expect(formatViewCount(0)).toBe("0");
    expect(formatViewCount(842)).toBe("842");
    expect(formatViewCount(1250)).toBe("1,3 rb");
    expect(formatViewCount(2000)).toBe("2 rb");
    expect(formatViewCount(1500000)).toBe("1,5 jt");
  });
});

describe("4. Editorial HTML Sanitizer", () => {
  it("strips XSS scripts and untrusted iframes while preserving editorial markup and YouTube embeds", () => {
    const dirty =
      '<h2>Judul</h2><p>Aman</p><script>alert("xss")</script>' +
      '<iframe src="https://evil.example/phish"></iframe>' +
      '<iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"></iframe>' +
      '<a href="https://kowantaranews.com">Eksternal</a>' +
      '<a href="/rubrik/nasional">Internal</a>';
    const clean = sanitizeEditorialHtml(dirty);

    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("evil.example");
    expect(clean).toContain("<h2>Judul</h2>");
    expect(clean).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('href="/rubrik/nasional"');
  });
});

describe("5. WordPress Importer & Baca Juga Stripper", () => {
  it("decodes HTML entities and strips unclickable inline Baca juga headings/paragraphs", () => {
    expect(decodeHtmlEntities("Ekonomi &amp; UKM &#8211; Kowantara")).toBe(
      "Ekonomi & UKM – Kowantara"
    );

    const raw =
      "<p>Paragraf satu.</p>" +
      "<h1><span><strong>Baca juga : Musim Tanam Padi Mundur</strong></span></h1>" +
      "<p>Paragraf dua.</p>";
    const stripped = stripInlineBacaJuga(raw);
    expect(stripped).toContain("Paragraf satu.");
    expect(stripped).toContain("Paragraf dua.");
    expect(stripped).not.toContain("Baca juga");
  });

  it("converts WordPress HTML blocks into TipTap ProseMirror JSON", () => {
    const doc = htmlToSimpleTiptapJson(
      "<h2>Subjudul</h2><p>Paragraf pembuka.</p><blockquote>Kutipan penting</blockquote><ul><li>Item 1</li><li>Item 2</li></ul><hr/>"
    );
    expect(doc.type).toBe("doc");
    const blocks = doc.content as Array<Record<string, unknown>>;
    expect(blocks).toHaveLength(5);
    expect(blocks[0]).toMatchObject({ type: "heading", attrs: { level: 2 } });
    expect(blocks[2]).toMatchObject({ type: "blockquote" });
    expect(blocks[3]).toMatchObject({ type: "bulletList" });
    expect(blocks[4]).toMatchObject({ type: "horizontalRule" });
  });
});

describe("6. Admin Authentication & Session JWT", () => {
  it("hashes/verifies passwords, signs/verifies JWTs, and rejects invalid tokens", async () => {
    const hash = await hashPassword("rahasia123");
    expect(await verifyPassword("rahasia123", hash)).toBe(true);
    expect(await verifyPassword("salah", hash)).toBe(false);

    const token = await signSessionToken({
      sub: "admin-1",
      email: "admin@kowantaranews.com",
      name: "Admin",
    });
    expect(await verifySessionToken(token)).toEqual({
      sub: "admin-1",
      email: "admin@kowantaranews.com",
      name: "Admin",
    });
    expect(await verifySessionToken("invalid.jwt.token")).toBeNull();

    const cookieOpts = getSessionCookieOptions();
    expect(cookieOpts.httpOnly).toBe(true);
    expect(cookieOpts.sameSite).toBe("lax");
    expect(cookieOpts.maxAge).toBe(60 * 60 * 24 * 7);
  });
});

describe("7. YouTube Video Parser & Embed Helpers", () => {
  it("extracts 11-char IDs from all YouTube URL formats and builds thumbnail/embed URLs", () => {
    expect(extractYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(extractYouTubeId("https://youtu.be/dQw4w9WgXcQ?t=12")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(extractYouTubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(extractYouTubeId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(extractYouTubeId("https://www.youtube.com/live/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(extractYouTubeId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeId("https://example.com/not-youtube")).toBeNull();

    expect(getYouTubeThumbnailUrl("dQw4w9WgXcQ", "hq")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg"
    );
    expect(getYouTubeThumbnailUrl("dQw4w9WgXcQ", "maxres")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    );
    expect(getYouTubeEmbedUrl("dQw4w9WgXcQ", true)).toContain(
      "youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    expect(getYouTubeEmbedUrl("dQw4w9WgXcQ", true)).toContain("autoplay=1");
  });
});

describe("8. Editorial Ad Slots Configuration", () => {
  it("defines all 6 ad positions with separate top (970x200) and mid (970x400) heights", () => {
    expect(AD_POSITIONS).toHaveLength(6);
    const header = AD_POSITIONS.find((p) => p.value === "HEADER_LEADERBOARD");
    const mid = AD_POSITIONS.find((p) => p.value === "HOME_MID_BANNER");
    const cat = AD_POSITIONS.find((p) => p.value === "CATEGORY_TOP");
    expect(header?.sizeHint).toBe("970×200 px");
    expect(mid?.sizeHint).toBe("970×400 px");
    expect(cat?.sizeHint).toBe("970×200 px");
  });
});

describe("9. Security Hardening Helpers", () => {
  it("escapes < in JSON-LD to prevent </script> breakout and validates GA4 IDs", () => {
    const escaped = safeJsonLd({ title: "Test </script><script>alert(1)</script>" });
    expect(escaped).not.toContain("</script>");
    expect(escaped).toContain("\\u003c/script>");

    expect(isValidGaMeasurementId("G-ABC123456")).toBe(true);
    expect(isValidGaMeasurementId("G-123'; alert(1);//")).toBe(false);
    expect(isValidGaMeasurementId("")).toBe(false);
  });

  it("enforces fixed-window rate limits per key", () => {
    resetRateLimitsForTest();
    expect(checkRateLimit("login:1.2.3.4", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("login:1.2.3.4", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("login:1.2.3.4", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });
});

describe("10. Mid-Article Read Also HTML Splitter", () => {
  it("splits top-level paragraphs into 3 balanced segments for 2 Read Also positions without cutting inside blockquotes", () => {
    const html =
      "<p>P1</p><blockquote><p>Quoted</p></blockquote><p>P2</p><p>P3</p><p>P4</p><p>P5</p><p>P6</p>";
    const segments = splitArticleHtmlIntoSegments(html, 2);
    expect(segments).toHaveLength(3);
    expect(segments[0]).toBe("<p>P1</p><blockquote><p>Quoted</p></blockquote><p>P2</p>");
    expect(segments[1]).toBe("<p>P3</p><p>P4</p>");
    expect(segments[2]).toBe("<p>P5</p><p>P6</p>");

    const { before, after } = splitArticleHtmlAtMidpoint(
      "<p>P1</p><p>P2</p><p>P3</p><p>P4</p>"
    );
    expect(before).toBe("<p>P1</p><p>P2</p>");
    expect(after).toBe("<p>P3</p><p>P4</p>");

    const single = splitArticleHtmlIntoSegments("<p>Only one paragraph.</p>", 2);
    expect(single).toEqual(["<p>Only one paragraph.</p>"]);
  });
});
