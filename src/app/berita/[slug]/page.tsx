import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/layout/PublicShell";
import { getArticleBySlug } from "@/lib/queries";
import {
  getSiteSettings,
  getCanonicalBase,
  resolveAbsoluteUrl,
  buildNewsArticleJsonLd,
  buildBreadcrumbJsonLd,
  safeJsonLd,
} from "@/lib/seo";
import { formatIndonesianDate } from "@/lib/reading-time";
import { ShareButtons } from "@/components/editorial/ShareButtons";
import { CompactStoryCard } from "@/components/editorial/ArticleCard";
import { AdSlot } from "@/components/editorial/AdSlot";
import { ArticleViewTracker } from "@/components/editorial/ArticleViewTracker";
import { InlineReadAlso } from "@/components/editorial/InlineReadAlso";
import { splitArticleHtmlIntoSegments } from "@/lib/article-html";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    getArticleBySlug(slug),
    getSiteSettings(),
  ]);

  if (!data) {
    return { title: "Berita Tidak Ditemukan" };
  }

  const { article } = data;
  const base = getCanonicalBase(settings.siteUrl);
  const canonical = article.canonicalUrl || `${base}/berita/${article.slug}`;
  const seoTitle = article.metaTitle || article.title;
  const seoDesc =
    article.metaDescription ||
    article.excerpt ||
    article.contentText.slice(0, 160);
  const ogImg =
    resolveAbsoluteUrl(article.ogImageUrl || article.coverMedia?.url, base) ||
    `${base}/api/og?title=${encodeURIComponent(article.title)}&category=${encodeURIComponent(article.category.name)}`;

  return {
    title: seoTitle,
    description: seoDesc,
    keywords: [
      article.focusKeyword,
      article.category.name,
      ...article.tags.map((t) => t.tag.name),
    ].filter((x): x is string => Boolean(x)),
    alternates: { canonical },
    robots: {
      index: !article.noIndex,
      follow: !article.noFollow,
    },
    openGraph: {
      type: "article",
      locale: "id_ID",
      url: canonical,
      title: article.ogTitle || seoTitle,
      description: article.ogDescription || seoDesc,
      publishedTime: (article.publishedAt || article.createdAt).toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      section: article.category.name,
      authors: [article.author.name],
      images: [{ url: ogImg, width: 1200, height: 630, alt: article.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.ogTitle || seoTitle,
      description: article.ogDescription || seoDesc,
      images: [ogImg],
    },
  };
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    getArticleBySlug(slug),
    getSiteSettings(),
  ]);

  if (!data) notFound();

  const { article, related } = data;
  const base = getCanonicalBase(settings.siteUrl);
  const articleUrl = `${base}/berita/${article.slug}`;
  const bodySegments = splitArticleHtmlIntoSegments(article.contentHtml, 2);
  const inlineSlots: Array<{
    articles: typeof related;
    variant: "cards" | "index";
  }> = [
    {
      articles: related.slice(0, 3),
      variant: "cards",
    },
    {
      articles: related.slice(3, 6),
      variant: "cards",
    },
  ];
  const inlineCountUsed =
    bodySegments.length >= 3 ? 6 : bodySegments.length === 2 ? 3 : 0;
  const bottomRelated =
    related.length > inlineCountUsed
      ? related.slice(inlineCountUsed, inlineCountUsed + 3)
      : related.slice(0, 3);

  const newsJsonLd = buildNewsArticleJsonLd({
    settings,
    title: article.title,
    description:
      article.metaDescription ||
      article.excerpt ||
      article.contentText.slice(0, 160),
    slug: article.slug,
    publishedAt: article.publishedAt || article.createdAt,
    updatedAt: article.updatedAt,
    authorName: article.author.name,
    authorSlug: article.author.slug,
    categoryName: article.category.name,
    imageUrl: article.ogImageUrl || article.coverMedia?.url,
    keywords: [
      article.focusKeyword,
      ...article.tags.map((t) => t.tag.name),
    ].filter((x): x is string => Boolean(x)),
    wordCount: article.wordCount,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(base, [
    { name: "Beranda", path: "/" },
    { name: article.category.name, path: `/rubrik/${article.category.slug}` },
    { name: article.title, path: `/berita/${article.slug}` },
  ]);

  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(newsJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />

      <article className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        {/* Centered Editorial Header */}
        <header className="mx-auto max-w-[740px]">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            <Link
              href={`/rubrik/${article.category.slug}`}
              className="text-[var(--accent)] hover:underline"
            >
              {article.category.name}
            </Link>
            <span>•</span>
            <span>{article.readingTimeMin} MENIT BACA</span>
            <span>•</span>
            <ArticleViewTracker
              slug={article.slug}
              initialViews={article.viewCount}
            />
          </div>

          <h1 className="mt-4 font-serif text-3xl font-bold leading-[1.1] tracking-[-0.02em] text-[var(--ink)] sm:text-5xl">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="mt-5 font-serif text-xl leading-relaxed text-[var(--ink-secondary)]">
              {article.excerpt}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-[var(--border)] py-4">
            <div className="text-xs">
              <p className="font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
                Oleh{" "}
                <Link
                  href={`/penulis/${article.author.slug}`}
                  className="hover:underline"
                >
                  {article.author.name}
                </Link>
              </p>
              <p className="mt-0.5 text-[var(--ink-muted)]">
                {article.author.roleTitle ? `${article.author.roleTitle} · ` : ""}
                Terbit {formatIndonesianDate(article.publishedAt || article.createdAt, "full")}
              </p>
            </div>
            <ShareButtons title={article.title} url={articleUrl} />
          </div>
        </header>

        {/* Wide Cover Photography */}
        {article.coverMedia?.url && (
          <figure className="mx-auto mt-9 max-w-[960px]">
            <div className="overflow-hidden bg-[var(--surface)]">
              <img
                src={article.coverMedia.url}
                alt={article.coverMedia.alt || article.title}
                className="w-full object-cover max-h-[580px]"
              />
            </div>
            {(article.coverCaption || article.coverMedia.caption) && (
              <figcaption className="mt-3 text-center text-xs text-[var(--ink-muted)]">
                {article.coverCaption || article.coverMedia.caption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Medium/Gazeta Prose Body with Multi-Position "Baca Juga" */}
        <div className="mt-10">
          {bodySegments.map((segmentHtml, idx) => {
            const slot = idx < bodySegments.length - 1 ? inlineSlots[idx] : null;
            return (
              <div key={idx}>
                <div
                  className="editorial-prose mx-auto max-w-[700px]"
                  dangerouslySetInnerHTML={{ __html: segmentHtml }}
                />
                {slot && slot.articles.length > 0 && (
                  <InlineReadAlso
                    articles={slot.articles}
                    variant={slot.variant}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Article Bottom Sponsor Slot */}
        <div className="mx-auto mt-10 mb-2 max-w-[700px]">
          <AdSlot position="ARTICLE_BOTTOM" />
        </div>

        {/* Tags & Bottom Share */}
        <footer className="mx-auto mt-12 max-w-[700px] border-t border-[var(--border)] pt-6">
          {article.tags.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span className="editorial-kicker mr-1">Topik:</span>
              {article.tags.map(({ tag }) => (
                <Link
                  key={tag.id}
                  href={`/topik/${tag.slug}`}
                  className="border border-[var(--border)] px-3 py-1 text-xs text-[var(--ink-secondary)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          <ShareButtons title={article.title} url={articleUrl} />

          {/* Editorial Author Byline Strip */}
          <div className="mt-8 flex items-start gap-4 border-y border-[var(--border)] py-6">
            {article.author.avatarUrl ? (
              <img
                src={article.author.avatarUrl}
                alt={article.author.name}
                className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] font-serif text-lg font-bold text-[var(--bg)]">
                {article.author.name
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Ditulis Oleh
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <Link
                  href={`/penulis/${article.author.slug}`}
                  className="font-serif text-xl font-bold text-[var(--ink)] hover:underline underline-offset-4"
                >
                  {article.author.name}
                </Link>
                {article.author.roleTitle && (
                  <span className="text-xs text-[var(--ink-muted)]">
                    · {article.author.roleTitle}
                  </span>
                )}
              </div>
              {article.author.bio && (
                <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {article.author.bio}
                </p>
              )}
            </div>
          </div>
        </footer>

        {/* Related Stories */}
        {bottomRelated.length > 0 && (
          <section className="mt-16 border-t border-[var(--border)] pt-10">
            <div className="mb-7 flex items-baseline justify-between">
              <div>
                <p className="editorial-kicker">Baca Juga</p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--ink)]">
                  Terkait di {article.category.name}
                </h2>
              </div>
              <Link
                href={`/rubrik/${article.category.slug}`}
                className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                Semua {article.category.name} →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-3">
              {bottomRelated.map((item) => (
                <CompactStoryCard key={item.id} article={item} />
              ))}
            </div>
          </section>
        )}
      </article>
    </PublicShell>
  );
}
