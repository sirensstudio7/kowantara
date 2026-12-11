import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { processAndSaveImage } from "./media-processor";
import { sanitizeEditorialHtml } from "./sanitize";
import { calculateReadingStats, stripHtmlToText } from "./reading-time";
import { makeSlug, normalizeRedirectPath } from "./slug";

export interface WpImportSummary {
  sourceUrl: string;
  categoriesImported: number;
  authorsImported: number;
  articlesImported: number;
  mediaDownloaded: number;
  pagesImported: number;
  redirectsCreated: number;
  errors: string[];
}

interface WpCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  count?: number;
}

interface WpPost {
  id: number;
  date_gmt?: string;
  date?: string;
  slug: string;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
  excerpt: { rendered: string };
  categories?: number[];
  tags?: number[];
  _embedded?: {
    author?: Array<{
      id: number;
      name: string;
      slug?: string;
      description?: string;
    }>;
    "wp:featuredmedia"?: Array<{
      source_url?: string;
      alt_text?: string;
      caption?: { rendered?: string };
      title?: { rendered?: string };
    }>;
    "wp:term"?: Array<
      Array<{
        id: number;
        name: string;
        slug: string;
        taxonomy: string;
      }>
    >;
  };
}

interface WpPage {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
}

const PRIMARY_NAV_SLUGS = new Set([
  "nasional",
  "politik",
  "ekonomi",
  "ekonomi-ukm",
  "berita-kowantara",
  "kowantara",
  "kuliner",
  "internasional",
  "opini",
  "ruang-opini",
  "ukm",
]);

export function decodeHtmlEntities(str: string): string {
  return (str || "")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&lsquo;|&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&hellip;/g, "…")
    .trim();
}

export function stripInlineBacaJuga(html: string): string {
  return (html || "").replace(
    /<(h[1-6]|p|div)[^>]*>(?:(?!<\/\1>)[\s\S])*?\bBaca\s+juga\s*:[\s\S]*?<\/\1>/gi,
    ""
  );
}

/**
 * Converts clean HTML blocks into a TipTap-compatible ProseMirror JSON document
 * without requiring a browser DOM.
 */
export function htmlToSimpleTiptapJson(html: string): Prisma.InputJsonObject {
  const cleanHtml = sanitizeEditorialHtml(stripInlineBacaJuga(html));
  const blocks: Prisma.InputJsonObject[] = [];

  // Split into top-level block elements
  const tokenRegex =
    /<(h[1-4]|p|blockquote|figure|ul|ol|hr)[^>]*>([\s\S]*?)<\/\1>|<hr\s*\/?>/gi;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(cleanHtml)) !== null) {
    const tag = (match[1] || "hr").toLowerCase();
    const inner = match[2] || "";

    if (tag === "hr") {
      blocks.push({ type: "horizontalRule" });
      continue;
    }

    if (tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4") {
      const text = decodeHtmlEntities(stripHtmlToText(inner));
      if (text) {
        blocks.push({
          type: "heading",
          attrs: { level: tag === "h1" ? 2 : Number(tag[1]) },
          content: [{ type: "text", text }],
        });
      }
      continue;
    }

    if (tag === "blockquote") {
      const text = decodeHtmlEntities(stripHtmlToText(inner));
      if (text) {
        blocks.push({
          type: "blockquote",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text }],
            },
          ],
        });
      }
      continue;
    }

    if (tag === "ul" || tag === "ol") {
      const liMatches = [...inner.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)];
      const items = liMatches
        .map((m) => decodeHtmlEntities(stripHtmlToText(m[1])))
        .filter(Boolean)
        .map((text) => ({
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text }] }],
        }));
      if (items.length > 0) {
        blocks.push({
          type: tag === "ul" ? "bulletList" : "orderedList",
          content: items,
        });
      }
      continue;
    }

    if (tag === "figure") {
      const imgMatch = inner.match(/<img[^>]+src="([^"]+)"[^>]*>/i);
      const altMatch = inner.match(/alt="([^"]*)"/i);
      const capMatch = inner.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i);
      if (imgMatch?.[1]) {
        blocks.push({
          type: "image",
          attrs: {
            src: imgMatch[1],
            alt: decodeHtmlEntities(altMatch?.[1] || ""),
            title: capMatch ? decodeHtmlEntities(stripHtmlToText(capMatch[1])) : null,
          },
        });
      }
      continue;
    }

    // Paragraph (may contain an inline image or text)
    const imgMatch = inner.match(/<img[^>]+src="([^"]+)"[^>]*>/i);
    if (imgMatch?.[1]) {
      const altMatch = inner.match(/alt="([^"]*)"/i);
      blocks.push({
        type: "image",
        attrs: {
          src: imgMatch[1],
          alt: decodeHtmlEntities(altMatch?.[1] || ""),
        },
      });
    }

    const text = decodeHtmlEntities(stripHtmlToText(inner));
    if (text) {
      blocks.push({
        type: "paragraph",
        content: [{ type: "text", text }],
      });
    }
  }

  if (blocks.length === 0) {
    const fallbackText = decodeHtmlEntities(stripHtmlToText(cleanHtml));
    blocks.push({
      type: "paragraph",
      content: fallbackText ? [{ type: "text", text: fallbackText }] : [],
    });
  }

  return {
    type: "doc",
    content: blocks,
  };
}

async function fetchJson<T>(url: string, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "KowantaraNewsImporter/1.0 (+https://kowantaranews.com)",
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function downloadAndProcessRemoteImage(
  imageUrl: string,
  alt?: string,
  caption?: string
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(imageUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "KowantaraNewsImporter/1.0",
      },
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < 200) return null;

    const urlObj = new URL(imageUrl);
    const originalName =
      urlObj.pathname.split("/").pop() || "wp-imported-image.jpg";

    return await processAndSaveImage({
      buffer,
      originalName,
      alt: alt || undefined,
      caption: caption || undefined,
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function importFromWordPress(options?: {
  sourceUrl?: string;
  maxPosts?: number;
  downloadMedia?: boolean;
}): Promise<WpImportSummary> {
  const sourceUrl = (
    options?.sourceUrl ||
    process.env.WP_SOURCE_URL ||
    "https://kowantaranews.com"
  ).replace(/\/+$/, "");
  const maxPosts = options?.maxPosts ?? 30;
  const downloadMedia = options?.downloadMedia ?? true;

  const summary: WpImportSummary = {
    sourceUrl,
    categoriesImported: 0,
    authorsImported: 0,
    articlesImported: 0,
    mediaDownloaded: 0,
    pagesImported: 0,
    redirectsCreated: 0,
    errors: [],
  };

  // Ensure default author exists
  const defaultAuthor = await prisma.author.upsert({
    where: { slug: "redaksi-kowantara" },
    update: {},
    create: {
      name: "Redaksi Kowantara",
      slug: "redaksi-kowantara",
      roleTitle: "Tim Redaksi KowantaraNews",
      bio: "Tim redaksi portal berita independen Komunitas Warung Nusantara (Kowantara).",
    },
  });

  // 1. Fetch & upsert categories
  const wpCatMap = new Map<number, string>();
  try {
    const wpCategories = await fetchJson<WpCategory[]>(
      `${sourceUrl}/wp-json/wp/v2/categories?per_page=100`
    );

    let primaryCount = 0;
    for (const cat of wpCategories) {
      if (cat.slug === "uncategorized") continue;
      const name = decodeHtmlEntities(cat.name);
      const slug = makeSlug(cat.slug || name, "rubrik");
      const shouldBePrimary =
        PRIMARY_NAV_SLUGS.has(slug) && primaryCount < 7;
      if (shouldBePrimary) primaryCount++;

      const saved = await prisma.category.upsert({
        where: { slug },
        update: {
          name,
          description: cat.description
            ? decodeHtmlEntities(stripHtmlToText(cat.description))
            : undefined,
          wpId: cat.id,
        },
        create: {
          name,
          slug,
          description: cat.description
            ? decodeHtmlEntities(stripHtmlToText(cat.description))
            : `Kumpulan berita dan informasi terkini seputar ${name} di Kowantara News.`,
          isPrimaryNav: shouldBePrimary,
          navOrder: shouldBePrimary ? primaryCount * 10 : 100 + cat.id,
          wpId: cat.id,
        },
      });
      wpCatMap.set(cat.id, saved.id);
      summary.categoriesImported++;
    }
  } catch (err) {
    summary.errors.push(
      `Gagal mengambil kategori WP: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  // Fallback category if none matched
  const fallbackCategory =
    (await prisma.category.findFirst({ orderBy: { navOrder: "asc" } })) ??
    (await prisma.category.create({
      data: {
        name: "Nasional",
        slug: "nasional",
        isPrimaryNav: true,
        navOrder: 10,
      },
    }));

  // 2. Fetch & upsert posts
  try {
    const wpPosts = await fetchJson<WpPost[]>(
      `${sourceUrl}/wp-json/wp/v2/posts?per_page=${Math.min(maxPosts, 50)}&_embed=1`
    );

    let heroAssigned = false;
    let picksAssigned = 0;

    for (const post of wpPosts) {
      try {
        const title = decodeHtmlEntities(stripHtmlToText(post.title?.rendered || ""));
        if (!title) continue;

        const slug = makeSlug(post.slug || title, `berita-${post.id}`);
        const cleanHtml = sanitizeEditorialHtml(
          stripInlineBacaJuga(post.content?.rendered || "")
        );
        const rawExcerpt = decodeHtmlEntities(
          stripHtmlToText(post.excerpt?.rendered || "")
        );
        const stats = calculateReadingStats(cleanHtml);
        const excerpt =
          rawExcerpt.length > 10
            ? rawExcerpt.slice(0, 240)
            : stats.plainText.slice(0, 200);
        const contentJson = htmlToSimpleTiptapJson(cleanHtml);

        // Author
        let authorId = defaultAuthor.id;
        const embeddedAuthor = post._embedded?.author?.[0];
        if (embeddedAuthor?.name) {
          const aSlug = makeSlug(embeddedAuthor.slug || embeddedAuthor.name, "penulis");
          const savedAuthor = await prisma.author.upsert({
            where: { slug: aSlug },
            update: { name: decodeHtmlEntities(embeddedAuthor.name) },
            create: {
              name: decodeHtmlEntities(embeddedAuthor.name),
              slug: aSlug,
              roleTitle: "Redaksi KowantaraNews",
              bio: embeddedAuthor.description
                ? decodeHtmlEntities(stripHtmlToText(embeddedAuthor.description))
                : null,
            },
          });
          authorId = savedAuthor.id;
          summary.authorsImported++;
        }

        // Category
        const firstWpCatId = post.categories?.[0];
        const categoryId =
          (firstWpCatId ? wpCatMap.get(firstWpCatId) : undefined) ??
          fallbackCategory.id;

        // Check existing article
        const existing = await prisma.article.findFirst({
          where: { OR: [{ wpId: post.id }, { slug }] },
          select: { id: true, coverMediaId: true },
        });

        // Featured image
        let coverMediaId = existing?.coverMediaId ?? null;
        let coverCaption: string | null = null;
        const featured = post._embedded?.["wp:featuredmedia"]?.[0];
        if (!coverMediaId && downloadMedia && featured?.source_url) {
          const altText =
            decodeHtmlEntities(featured.alt_text || "") || title;
          coverCaption = featured.caption?.rendered
            ? decodeHtmlEntities(stripHtmlToText(featured.caption.rendered))
            : null;
          const media = await downloadAndProcessRemoteImage(
            featured.source_url,
            altText,
            coverCaption || undefined
          );
          if (media) {
            coverMediaId = media.id;
            summary.mediaDownloaded++;
          }
        }

        const publishedAt = post.date_gmt
          ? new Date(`${post.date_gmt}Z`)
          : post.date
            ? new Date(post.date)
            : new Date();

        const makeHero = !heroAssigned && Boolean(coverMediaId);
        if (makeHero) heroAssigned = true;

        const makePick = !makeHero && picksAssigned < 4 && Boolean(coverMediaId);
        if (makePick) picksAssigned++;

        const savedArticle = await prisma.article.upsert({
          where: existing ? { id: existing.id } : { slug },
          update: {
            title,
            excerpt,
            contentJson,
            contentHtml: cleanHtml,
            contentText: stats.plainText,
            wordCount: stats.wordCount,
            readingTimeMin: stats.readingTimeMin,
            categoryId,
            authorId,
            coverMediaId,
            coverCaption,
            wpId: post.id,
            wpOriginalUrl: post.link,
          },
          create: {
            title,
            slug,
            excerpt,
            contentJson,
            contentHtml: cleanHtml,
            contentText: stats.plainText,
            wordCount: stats.wordCount,
            readingTimeMin: stats.readingTimeMin,
            status: "PUBLISHED",
            publishedAt,
            isFeaturedHero: makeHero,
            isEditorsPick: makePick,
            editorsPickOrder: makePick ? picksAssigned : 0,
            categoryId,
            authorId,
            coverMediaId,
            coverCaption,
            metaTitle: title.slice(0, 65),
            metaDescription: excerpt.slice(0, 160),
            wpId: post.id,
            wpOriginalUrl: post.link,
          },
        });

        // Tags from embedded terms
        const embeddedTagGroups = post._embedded?.["wp:term"] || [];
        const wpTags = embeddedTagGroups
          .flat()
          .filter((t) => t.taxonomy === "post_tag");
        for (const t of wpTags.slice(0, 6)) {
          const tagSlug = makeSlug(t.slug || t.name, "topik");
          const savedTag = await prisma.tag.upsert({
            where: { slug: tagSlug },
            update: { name: decodeHtmlEntities(t.name) },
            create: {
              name: decodeHtmlEntities(t.name),
              slug: tagSlug,
              wpId: t.id,
            },
          });
          await prisma.articleTag.upsert({
            where: {
              articleId_tagId: {
                articleId: savedArticle.id,
                tagId: savedTag.id,
              },
            },
            update: {},
            create: {
              articleId: savedArticle.id,
              tagId: savedTag.id,
            },
          });
        }

        // Auto-create 301 Redirect from old WordPress URL path -> /berita/[slug]
        if (post.link) {
          try {
            const oldPathname = normalizeRedirectPath(new URL(post.link).pathname);
            const targetPath = `/berita/${savedArticle.slug}`;
            if (oldPathname !== "/" && oldPathname !== targetPath) {
              await prisma.redirectRule.upsert({
                where: { fromPath: oldPathname },
                update: { toPath: targetPath },
                create: {
                  fromPath: oldPathname,
                  toPath: targetPath,
                  type: "PERMANENT_301",
                  isActive: true,
                },
              });
              summary.redirectsCreated++;
            }
          } catch {
            // Ignore malformed links
          }
        }

        summary.articlesImported++;
      } catch (postErr) {
        summary.errors.push(
          `Artikel WP #${post.id}: ${postErr instanceof Error ? postErr.message : String(postErr)}`
        );
      }
    }
  } catch (err) {
    summary.errors.push(
      `Gagal mengambil artikel WP: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  // 3. Fetch & upsert static press pages
  try {
    const wpPages = await fetchJson<WpPage[]>(
      `${sourceUrl}/wp-json/wp/v2/pages?per_page=30`
    );

    let order = 1;
    for (const page of wpPages) {
      const title = decodeHtmlEntities(stripHtmlToText(page.title?.rendered || ""));
      if (!title) continue;
      const slug = makeSlug(page.slug || title, `halaman-${page.id}`);
      const cleanHtml = sanitizeEditorialHtml(page.content?.rendered || "");
      const contentJson = htmlToSimpleTiptapJson(cleanHtml);

      await prisma.staticPage.upsert({
        where: { slug },
        update: {
          title,
          contentHtml: cleanHtml,
          contentJson,
          wpId: page.id,
        },
        create: {
          title,
          slug,
          contentHtml: cleanHtml,
          contentJson,
          metaTitle: title,
          metaDescription: stripHtmlToText(cleanHtml).slice(0, 155),
          isPublished: true,
          showInFooter: true,
          footerOrder: order++,
          wpId: page.id,
        },
      });
      summary.pagesImported++;
    }
  } catch (err) {
    summary.errors.push(
      `Gagal mengambil halaman statis WP: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  return summary;
}
