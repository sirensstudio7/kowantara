import type { MetadataRoute } from "next";
import { getSiteSettings, getCanonicalBase } from "@/lib/seo";

export const revalidate = 300;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getSiteSettings();
  const base = getCanonicalBase(settings.siteUrl);

  const lines = (settings.robotsTxt || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const disallow: string[] = [];
  const allow: string[] = [];

  for (const line of lines) {
    if (line.toLowerCase().startsWith("disallow:")) {
      const val = line.slice(9).trim();
      if (val) disallow.push(val);
    } else if (line.toLowerCase().startsWith("allow:")) {
      const val = line.slice(6).trim();
      if (val) allow.push(val);
    }
  }

  return {
    rules: {
      userAgent: "*",
      allow: allow.length ? allow : ["/"],
      disallow: disallow.length ? disallow : ["/admin", "/api"],
    },
    sitemap: [`${base}/sitemap.xml`, `${base}/news-sitemap.xml`],
  };
}
