import { NextResponse } from "next/server";
import { getSiteSettings, getCanonicalBase } from "@/lib/seo";
import { getSitemapEntities } from "@/lib/queries";

export const revalidate = 300;

function escapeXml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const [settings, { articles }] = await Promise.all([
    getSiteSettings(),
    getSitemapEntities(),
  ]);
  const base = getCanonicalBase(settings.siteUrl);

  const itemsXml = articles
    .slice(0, 100)
    .map((a) => {
      const pubDate = (a.publishedAt || a.createdAt).toISOString();
      const keywords = [a.category.name, a.focusKeyword]
        .filter(Boolean)
        .join(", ");
      return `  <url>
    <loc>${escapeXml(`${base}/berita/${a.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(settings.siteName)}</news:name>
        <news:language>id</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>
      ${keywords ? `<news:keywords>${escapeXml(keywords)}</news:keywords>` : ""}
    </news:news>
  </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${itemsXml}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
