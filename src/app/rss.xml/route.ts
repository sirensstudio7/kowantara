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

  const items = articles
    .slice(0, 30)
    .map((a) => {
      const link = `${base}/berita/${a.slug}`;
      const pubDate = (a.publishedAt || a.createdAt).toUTCString();
      const desc = a.excerpt || a.contentText.slice(0, 220);
      return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(a.category.name)}</category>
      <description>${escapeXml(desc)}</description>
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(settings.siteName)}</title>
    <link>${escapeXml(base)}</link>
    <description>${escapeXml(settings.defaultMetaDesc)}</description>
    <language>id-ID</language>
    <atom:link href="${escapeXml(`${base}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
