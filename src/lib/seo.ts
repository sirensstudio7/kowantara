import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { isStaticDemoMode, getDemoSnapshot } from "./demo-fallback";

export const DEFAULT_SITE_SETTINGS = {
  id: "global",
  siteName: "Kowantara News",
  mastheadText: "Kowantara",
  tagline: "PORTAL BERITA INDEPENDEN KOWANTARA",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949",
  titleTemplate: "%s | Kowantara News",
  defaultMetaTitle:
    "Kowantara News — Portal Berita Independen & Suara Komunitas Warteg Nusantara",
  defaultMetaDesc:
    "Berita terkini nasional, politik, ekonomi, UKM, kuliner, dan informasi seputar Komunitas Warung Nusantara (Kowantara).",
  defaultKeywords:
    "kowantara, warteg, berita nasional, ukm, kuliner, politik, ekonomi",
  defaultOgImageUrl: null as string | null,
  faviconUrl: null as string | null,
  googleVerification: null as string | null,
  bingVerification: null as string | null,
  gaMeasurementId: null as string | null,
  gtmContainerId: null as string | null,
  robotsTxt: "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\n",
  orgName: "Kowantara News",
  orgAddress:
    "Graha Kopindo Lt. 2, Jl. Lapangan Roos Raya No. 52/IV, Tebet, Jakarta Selatan 12830",
  orgEmail: "redaksi@kowantaranews.com",
  orgSocialLinks: {
    facebook: "https://facebook.com/kowantaranews",
    twitter: "https://x.com/kowantaranews",
    instagram: "https://instagram.com/kowantaranews",
    youtube: "https://youtube.com/@kowantaranews",
  } as Record<string, string>,
};

export const getSiteSettings = unstable_cache(
  async () => {
    if (isStaticDemoMode()) {
      const snap = getDemoSnapshot().settings;
      if (!snap) return DEFAULT_SITE_SETTINGS;
      return {
        ...DEFAULT_SITE_SETTINGS,
        ...snap,
        orgSocialLinks:
          (snap.orgSocialLinks as Record<string, string> | null) ??
          DEFAULT_SITE_SETTINGS.orgSocialLinks,
      };
    }
    try {
      const settings = await prisma.siteSettings.findUnique({
        where: { id: "global" },
      });
      if (!settings) return DEFAULT_SITE_SETTINGS;
      return {
        ...DEFAULT_SITE_SETTINGS,
        ...settings,
        orgSocialLinks:
          (settings.orgSocialLinks as Record<string, string> | null) ??
          DEFAULT_SITE_SETTINGS.orgSocialLinks,
      };
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  },
  ["site-settings"],
  { tags: ["site-settings"], revalidate: 60 }
);

export function getCanonicalBase(siteUrl?: string): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL || siteUrl || "http://localhost:4949";
  return raw.replace(/\/+$/, "");
}

export function resolveAbsoluteUrl(
  urlOrPath: string | null | undefined,
  baseUrl: string
): string | undefined {
  if (!urlOrPath) return undefined;
  if (urlOrPath.startsWith("http://") || urlOrPath.startsWith("https://")) {
    return urlOrPath;
  }
  return `${baseUrl}${urlOrPath.startsWith("/") ? "" : "/"}${urlOrPath}`;
}

export function applyTitleTemplate(title: string, template: string): string {
  if (!template.includes("%s")) return `${title} | ${template}`;
  return template.replace("%s", title);
}

export async function buildBaseMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const base = getCanonicalBase(s.siteUrl);
  const ogImg =
    resolveAbsoluteUrl(s.defaultOgImageUrl, base) ||
    `${base}/api/og?title=${encodeURIComponent(s.siteName)}`;

  return {
    metadataBase: new URL(base),
    title: {
      default: s.defaultMetaTitle,
      template: s.titleTemplate,
    },
    description: s.defaultMetaDesc,
    keywords: s.defaultKeywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
    verification: {
      google: s.googleVerification || undefined,
      other: s.bingVerification
        ? { "msvalidate.01": s.bingVerification }
        : undefined,
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: s.siteName,
      title: s.defaultMetaTitle,
      description: s.defaultMetaDesc,
      url: base,
      images: [{ url: ogImg, width: 1200, height: 630, alt: s.siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: s.defaultMetaTitle,
      description: s.defaultMetaDesc,
      images: [ogImg],
    },
    alternates: {
      canonical: base,
      types: {
        "application/rss+xml": `${base}/rss.xml`,
      },
    },
  };
}

export function buildNewsMediaOrgJsonLd(
  s: Awaited<ReturnType<typeof getSiteSettings>>
) {
  const base = getCanonicalBase(s.siteUrl);
  const socialUrls = Object.values(s.orgSocialLinks || {}).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: s.orgName,
    url: base,
    email: s.orgEmail,
    address: {
      "@type": "PostalAddress",
      streetAddress: s.orgAddress,
      addressCountry: "ID",
    },
    sameAs: socialUrls,
  };
}

export function buildWebsiteSearchJsonLd(
  s: Awaited<ReturnType<typeof getSiteSettings>>
) {
  const base = getCanonicalBase(s.siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: s.siteName,
    url: base,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${base}/cari?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildNewsArticleJsonLd(params: {
  settings: Awaited<ReturnType<typeof getSiteSettings>>;
  title: string;
  description: string;
  slug: string;
  publishedAt: Date | string;
  updatedAt: Date | string;
  authorName: string;
  authorSlug: string;
  categoryName: string;
  imageUrl?: string | null;
  keywords?: string[];
  wordCount?: number;
}) {
  const base = getCanonicalBase(params.settings.siteUrl);
  const url = `${base}/berita/${params.slug}`;
  const img =
    resolveAbsoluteUrl(params.imageUrl, base) ||
    `${base}/api/og?title=${encodeURIComponent(params.title)}`;

  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    headline: params.title,
    description: params.description,
    image: [img],
    datePublished: new Date(params.publishedAt).toISOString(),
    dateModified: new Date(params.updatedAt).toISOString(),
    articleSection: params.categoryName,
    inLanguage: "id-ID",
    wordCount: params.wordCount || undefined,
    keywords: params.keywords?.length ? params.keywords.join(", ") : undefined,
    author: {
      "@type": "Person",
      name: params.authorName,
      url: `${base}/penulis/${params.authorSlug}`,
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      name: params.settings.orgName,
      url: base,
    },
  };
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function isValidGaMeasurementId(id: string | null | undefined): boolean {
  if (!id) return false;
  return /^G-[A-Z0-9]{4,20}$/i.test(id.trim());
}

export function buildBreadcrumbJsonLd(
  baseUrl: string,
  items: { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${baseUrl}${item.path}`,
    })),
  };
}
