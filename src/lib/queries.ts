import { prisma } from "./prisma";
import { Prisma } from "@prisma/client";
import { isStaticDemoMode, getDemoSnapshot } from "./demo-fallback";

export const articleCardInclude = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  author: {
    select: { id: true, name: true, slug: true, roleTitle: true },
  },
  coverMedia: {
    select: {
      id: true,
      url: true,
      cardUrl: true,
      thumbUrl: true,
      alt: true,
      width: true,
      height: true,
    },
  },
} satisfies Prisma.ArticleInclude;

export type ArticleCardData = Prisma.ArticleGetPayload<{
  include: typeof articleCardInclude;
}>;

export function publishedArticleWhere(): Prisma.ArticleWhereInput {
  return {
    OR: [
      { status: "PUBLISHED" },
      {
        status: "SCHEDULED",
        scheduledAt: { lte: new Date() },
      },
    ],
  };
}

function demoArticlesAsCards(): ArticleCardData[] {
  return getDemoSnapshot().articles as unknown as ArticleCardData[];
}

export async function getNavigationData() {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const categories = snap.categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      isPrimaryNav: c.isPrimaryNav,
      navOrder: c.navOrder,
      _count: {
        articles: snap.articles.filter((a) => a.categoryId === c.id).length,
      },
    }));
    const primaryCategories = categories.filter((c) => c.isPrimaryNav).slice(0, 7);
    const secondaryCategories = categories.filter(
      (c) => !primaryCategories.some((p) => p.id === c.id)
    );
    const footerPages = snap.staticPages
      .filter((p) => p.isPublished && p.showInFooter)
      .sort((a, b) => a.footerOrder - b.footerOrder)
      .map((p) => ({ id: p.id, title: p.title, slug: p.slug }));
    return { primaryCategories, secondaryCategories, allCategories: categories, footerPages };
  }

  const [categories, footerPages] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ isPrimaryNav: "desc" }, { navOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        isPrimaryNav: true,
        navOrder: true,
        _count: { select: { articles: { where: publishedArticleWhere() } } },
      },
    }),
    prisma.staticPage.findMany({
      where: { isPublished: true, showInFooter: true },
      orderBy: { footerOrder: "asc" },
      select: { id: true, title: true, slug: true },
    }),
  ]);

  const primaryCategories = categories.filter((c) => c.isPrimaryNav).slice(0, 7);
  const secondaryCategories = categories.filter(
    (c) => !primaryCategories.some((p) => p.id === c.id)
  );

  return { primaryCategories, secondaryCategories, allCategories: categories, footerPages };
}

function buildHomepageSections(
  explicitHeroes: ArticleCardData[],
  explicitPicks: ArticleCardData[],
  recentArticles: ArticleCardData[]
) {
  const usedIds = new Set<string>();
  const heroSlides: ArticleCardData[] = [];

  for (const h of explicitHeroes) {
    if (!usedIds.has(h.id) && heroSlides.length < 4) {
      heroSlides.push(h);
      usedIds.add(h.id);
    }
  }
  for (const r of recentArticles) {
    if (!usedIds.has(r.id) && heroSlides.length < 4) {
      heroSlides.push(r);
      usedIds.add(r.id);
    }
  }

  const hero = heroSlides[0] ?? null;

  const editorsPicks: ArticleCardData[] = [];
  for (const p of explicitPicks) {
    if (!usedIds.has(p.id) && editorsPicks.length < 4) {
      editorsPicks.push(p);
      usedIds.add(p.id);
    }
  }
  for (const r of recentArticles) {
    if (!usedIds.has(r.id) && editorsPicks.length < 4) {
      editorsPicks.push(r);
      usedIds.add(r.id);
    }
  }

  const remaining = recentArticles.filter((a) => !usedIds.has(a.id));
  const fourColGrid = recentArticles.slice(0, 4);
  const threeColGrid = remaining.slice(0, 3);
  const showcaseGrid = remaining.slice(3, 7);
  const indexList =
    recentArticles.length >= 16
      ? recentArticles.slice(11, 16)
      : recentArticles.slice(0, 5);

  return {
    hero,
    heroSlides,
    editorsPicks,
    fourColGrid,
    threeColGrid,
    showcaseGrid: showcaseGrid.length > 0 ? showcaseGrid : remaining.slice(0, 4),
    indexList,
  };
}

export async function getHomepageData() {
  if (isStaticDemoMode()) {
    const all = demoArticlesAsCards();
    const explicitHeroes = all.filter((a) => a.isFeaturedHero).slice(0, 4);
    const explicitPicks = all
      .filter((a) => a.isEditorsPick)
      .sort((a, b) => a.editorsPickOrder - b.editorsPickOrder)
      .slice(0, 4);
    return buildHomepageSections(explicitHeroes, explicitPicks, all.slice(0, 28));
  }

  const where = publishedArticleWhere();
  const [explicitHeroes, explicitPicks, recentArticles] = await Promise.all([
    prisma.article.findMany({
      where: { ...where, isFeaturedHero: true },
      orderBy: { publishedAt: "desc" },
      take: 4,
      include: articleCardInclude,
    }),
    prisma.article.findMany({
      where: { ...where, isEditorsPick: true },
      orderBy: [{ editorsPickOrder: "asc" }, { publishedAt: "desc" }],
      take: 4,
      include: articleCardInclude,
    }),
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      take: 28,
      include: articleCardInclude,
    }),
  ]);

  return buildHomepageSections(explicitHeroes, explicitPicks, recentArticles);
}

export async function getPublishedVideos(limit = 12) {
  if (isStaticDemoMode()) {
    return getDemoSnapshot().videos.slice(0, limit);
  }
  try {
    return await prisma.video.findMany({
      where: { isPublished: true },
      orderBy: [
        { isFeatured: "desc" },
        { sortOrder: "asc" },
        { publishedAt: "desc" },
      ],
      take: limit,
    });
  } catch {
    return [];
  }
}

export async function getMostReadArticles(limit = 5) {
  if (isStaticDemoMode()) {
    return [...demoArticlesAsCards()]
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, limit);
  }
  try {
    return await prisma.article.findMany({
      where: publishedArticleWhere(),
      orderBy: [{ viewCount: "desc" }, { publishedAt: "desc" }],
      take: limit,
      include: articleCardInclude,
    });
  } catch {
    return [];
  }
}

export interface CategoryDirectoryCard {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  articleCount: number;
  latestArticle: {
    title: string;
    slug: string;
    coverUrl: string | null;
    coverAlt: string | null;
  } | null;
}

export async function getCategoryDirectoryCards(limit = 8): Promise<{
  featured: CategoryDirectoryCard[];
  others: Array<{ id: string; name: string; slug: string; articleCount: number }>;
}> {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const mapped: CategoryDirectoryCard[] = snap.categories.map((c) => {
      const catArticles = snap.articles.filter((a) => a.categoryId === c.id);
      const latest = catArticles[0] ?? null;
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        articleCount: catArticles.length,
        latestArticle: latest
          ? {
              title: latest.title,
              slug: latest.slug,
              coverUrl:
                latest.coverMedia?.cardUrl ||
                latest.coverMedia?.url ||
                latest.coverMedia?.thumbUrl ||
                null,
              coverAlt: latest.coverMedia?.alt || latest.title,
            }
          : null,
      };
    });

    const sorted = [...mapped].sort((a, b) => {
      if (b.articleCount !== a.articleCount) return b.articleCount - a.articleCount;
      return a.name.localeCompare(b.name);
    });

    const featured = sorted.filter((c) => c.articleCount > 0).slice(0, limit);
    const featuredIds = new Set(featured.map((c) => c.id));
    const others = sorted
      .filter((c) => !featuredIds.has(c.id))
      .slice(0, 8)
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        articleCount: c.articleCount,
      }));

    return { featured, others };
  }

  try {
    const where = publishedArticleWhere();
    const categories = await prisma.category.findMany({
      orderBy: [{ isPrimaryNav: "desc" }, { navOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: { select: { articles: { where } } },
        articles: {
          where,
          orderBy: { publishedAt: "desc" },
          take: 1,
          select: {
            title: true,
            slug: true,
            coverMedia: {
              select: { url: true, cardUrl: true, thumbUrl: true, alt: true },
            },
          },
        },
      },
    });

    const mapped: CategoryDirectoryCard[] = categories.map((c) => {
      const latest = c.articles[0] ?? null;
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        articleCount: c._count.articles,
        latestArticle: latest
          ? {
              title: latest.title,
              slug: latest.slug,
              coverUrl:
                latest.coverMedia?.cardUrl ||
                latest.coverMedia?.url ||
                latest.coverMedia?.thumbUrl ||
                null,
              coverAlt: latest.coverMedia?.alt || latest.title,
            }
          : null,
      };
    });

    const sorted = [...mapped].sort((a, b) => {
      if (b.articleCount !== a.articleCount) return b.articleCount - a.articleCount;
      return a.name.localeCompare(b.name);
    });

    const featured = sorted.filter((c) => c.articleCount > 0).slice(0, limit);
    const featuredIds = new Set(featured.map((c) => c.id));
    const others = sorted
      .filter((c) => !featuredIds.has(c.id))
      .slice(0, 8)
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        articleCount: c.articleCount,
      }));

    return { featured, others };
  } catch {
    return { featured: [], others: [] };
  }
}

export async function getArticleBySlug(slug: string) {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const article = snap.articles.find((a) => a.slug === slug);
    if (!article) return null;
    const sameCategory = snap.articles.filter(
      (a) => a.categoryId === article.categoryId && a.id !== article.id
    );
    const usedIds = new Set([article.id, ...sameCategory.map((a) => a.id)]);
    const fallback = snap.articles.filter((a) => !usedIds.has(a.id));
    const related = [...sameCategory, ...fallback].slice(
      0,
      9
    ) as unknown as ArticleCardData[];
    return {
      article: article as unknown as Prisma.ArticleGetPayload<{
        include: {
          category: true;
          author: true;
          coverMedia: true;
          tags: { include: { tag: true } };
        };
      }>,
      related,
    };
  }

  const article = await prisma.article.findUnique({
    where: { slug },
    include: {
      category: true,
      author: true,
      coverMedia: true,
      tags: {
        include: { tag: true },
      },
    },
  });

  if (!article) return null;

  const isVisible =
    article.status === "PUBLISHED" ||
    (article.status === "SCHEDULED" &&
      article.scheduledAt &&
      article.scheduledAt <= new Date());

  if (!isVisible) return null;

  const sameCategory = await prisma.article.findMany({
    where: {
      ...publishedArticleWhere(),
      categoryId: article.categoryId,
      id: { not: article.id },
    },
    orderBy: { publishedAt: "desc" },
    take: 9,
    include: articleCardInclude,
  });

  let related = sameCategory;
  if (related.length < 9) {
    const excludeIds = [article.id, ...related.map((a) => a.id)];
    const fallback = await prisma.article.findMany({
      where: {
        ...publishedArticleWhere(),
        id: { notIn: excludeIds },
      },
      orderBy: { publishedAt: "desc" },
      take: 9 - related.length,
      include: articleCardInclude,
    });
    related = [...related, ...fallback];
  }

  return { article, related };
}

export async function getCategoryArchiveData(
  slug: string,
  page = 1,
  pageSize = 12
) {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const category = snap.categories.find((c) => c.slug === slug) ?? null;
    if (!category) return null;
    const all = snap.articles.filter(
      (a) => a.categoryId === category.id
    ) as unknown as ArticleCardData[];
    const total = all.length;
    const articles = all.slice((page - 1) * pageSize, page * pageSize);
    return { category, articles, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
  }

  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) return null;

  const where = { ...publishedArticleWhere(), categoryId: category.id };
  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: articleCardInclude,
    }),
    prisma.article.count({ where }),
  ]);

  return { category, articles, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getIndeksArchiveData(
  activeRubrik = "",
  page = 1,
  pageSize = 16
) {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const categories = snap.categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    }));
    const filtered = (
      activeRubrik
        ? snap.articles.filter((a) => a.category.slug === activeRubrik)
        : snap.articles
    ) as unknown as ArticleCardData[];
    const total = filtered.length;
    const articles = filtered.slice((page - 1) * pageSize, page * pageSize);
    return {
      categories,
      articles,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  const where = {
    ...publishedArticleWhere(),
    ...(activeRubrik ? { category: { slug: activeRubrik } } : {}),
  };

  const [categories, articles, total] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ isPrimaryNav: "desc" }, { navOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: articleCardInclude,
    }),
    prisma.article.count({ where }),
  ]);

  return {
    categories,
    articles,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAuthorArchiveData(slug: string) {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const author = snap.authors.find((a) => a.slug === slug) ?? null;
    if (!author) return null;
    const articles = snap.articles.filter(
      (a) => a.authorId === author.id
    ) as unknown as ArticleCardData[];
    return { author, articles };
  }

  const author = await prisma.author.findUnique({ where: { slug } });
  if (!author) return null;
  const articles = await prisma.article.findMany({
    where: { ...publishedArticleWhere(), authorId: author.id },
    orderBy: { publishedAt: "desc" },
    take: 30,
    include: articleCardInclude,
  });
  return { author, articles };
}

export async function getTopicArchiveData(slug: string) {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const tag = snap.tags.find((t) => t.slug === slug) ?? null;
    if (!tag) return null;
    const articles = snap.articles.filter((a) =>
      a.tags.some((t) => t.tag.slug === slug)
    ) as unknown as ArticleCardData[];
    return { tag, articles };
  }

  const tag = await prisma.tag.findUnique({ where: { slug } });
  if (!tag) return null;
  const articles = await prisma.article.findMany({
    where: {
      ...publishedArticleWhere(),
      tags: { some: { tagId: tag.id } },
    },
    orderBy: { publishedAt: "desc" },
    take: 24,
    include: articleCardInclude,
  });
  return { tag, articles };
}

export async function getStaticPageBySlug(slug: string) {
  if (isStaticDemoMode()) {
    const page = getDemoSnapshot().staticPages.find(
      (p) => p.slug === slug && p.isPublished
    );
    return page ?? null;
  }
  const page = await prisma.staticPage.findUnique({ where: { slug } });
  if (!page || !page.isPublished) return null;
  return page;
}

export async function getSitemapEntities() {
  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    return {
      articles: snap.articles
        .filter((a) => !a.noIndex)
        .map((a) => ({
          slug: a.slug,
          title: a.title,
          excerpt: a.excerpt,
          contentText: a.contentText,
          publishedAt: a.publishedAt,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
          focusKeyword: a.focusKeyword,
          category: { name: a.category.name },
          author: { name: a.author.name },
        })),
      categories: snap.categories.map((c) => ({
        slug: c.slug,
        updatedAt: c.updatedAt,
      })),
      pages: snap.staticPages
        .filter((p) => p.isPublished)
        .map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })),
    };
  }

  const [articles, categories, pages] = await Promise.all([
    prisma.article.findMany({
      where: { ...publishedArticleWhere(), noIndex: false },
      orderBy: { publishedAt: "desc" },
      take: 1000,
      select: {
        slug: true,
        title: true,
        excerpt: true,
        contentText: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
        focusKeyword: true,
        category: { select: { name: true } },
        author: { select: { name: true } },
      },
    }),
    prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.staticPage.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  return { articles, categories, pages };
}

export async function searchPublishedArticles(params: {
  query: string;
  categorySlug?: string;
  page?: number;
  pageSize?: number;
}) {
  const q = params.query.trim();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, params.pageSize ?? 12));
  const skip = (page - 1) * pageSize;

  if (isStaticDemoMode()) {
    const snap = getDemoSnapshot();
    const lower = q.toLowerCase();
    const matched = snap.articles.filter((a) => {
      if (params.categorySlug && a.category.slug !== params.categorySlug) {
        return false;
      }
      if (!lower) return true;
      return (
        a.title.toLowerCase().includes(lower) ||
        (a.excerpt || "").toLowerCase().includes(lower) ||
        a.contentText.toLowerCase().includes(lower)
      );
    }) as unknown as ArticleCardData[];
    const total = matched.length;
    return {
      items: matched.slice(skip, skip + pageSize),
      total,
      page,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  const baseWhere: Prisma.ArticleWhereInput = {
    ...publishedArticleWhere(),
    ...(params.categorySlug
      ? { category: { slug: params.categorySlug } }
      : {}),
  };

  if (!q) {
    const [items, total] = await Promise.all([
      prisma.article.findMany({
        where: baseWhere,
        orderBy: { publishedAt: "desc" },
        skip,
        take: pageSize,
        include: articleCardInclude,
      }),
      prisma.article.count({ where: baseWhere }),
    ]);
    return { items, total, page, totalPages: Math.ceil(total / pageSize) };
  }

  try {
    const ftsIds = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM "Article"
      WHERE (status = 'PUBLISHED' OR (status = 'SCHEDULED' AND "scheduledAt" <= NOW()))
        AND (
          to_tsvector('indonesian', coalesce(title, '') || ' ' || coalesce(excerpt, '') || ' ' || coalesce("contentText", ''))
          @@ plainto_tsquery('indonesian', ${q})
          OR title ILIKE ${`%${q}%`}
          OR excerpt ILIKE ${`%${q}%`}
        )
      ORDER BY
        ts_rank(
          to_tsvector('indonesian', coalesce(title, '') || ' ' || coalesce(excerpt, '') || ' ' || coalesce("contentText", '')),
          plainto_tsquery('indonesian', ${q})
        ) DESC,
        "publishedAt" DESC
      LIMIT ${pageSize} OFFSET ${skip}
    `;

    const countRows = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*)::bigint as total
      FROM "Article"
      WHERE (status = 'PUBLISHED' OR (status = 'SCHEDULED' AND "scheduledAt" <= NOW()))
        AND (
          to_tsvector('indonesian', coalesce(title, '') || ' ' || coalesce(excerpt, '') || ' ' || coalesce("contentText", ''))
          @@ plainto_tsquery('indonesian', ${q})
          OR title ILIKE ${`%${q}%`}
          OR excerpt ILIKE ${`%${q}%`}
        )
    `;

    const ids = ftsIds.map((r) => r.id);
    const total = Number(countRows[0]?.total ?? 0);

    if (ids.length === 0) {
      return { items: [], total: 0, page, totalPages: 0 };
    }

    const fetched = await prisma.article.findMany({
      where: {
        id: { in: ids },
        ...(params.categorySlug
          ? { category: { slug: params.categorySlug } }
          : {}),
      },
      include: articleCardInclude,
    });

    const mapById = new Map(fetched.map((a) => [a.id, a]));
    const ordered = ids
      .map((id) => mapById.get(id))
      .filter((a): a is ArticleCardData => Boolean(a));

    return {
      items: ordered,
      total,
      page,
      totalPages: Math.ceil(total / pageSize),
    };
  } catch {
    const fallbackWhere: Prisma.ArticleWhereInput = {
      ...baseWhere,
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { excerpt: { contains: q, mode: "insensitive" } },
        { contentText: { contains: q, mode: "insensitive" } },
      ],
    };
    const [items, total] = await Promise.all([
      prisma.article.findMany({
        where: fallbackWhere,
        orderBy: { publishedAt: "desc" },
        skip,
        take: pageSize,
        include: articleCardInclude,
      }),
      prisma.article.count({ where: fallbackWhere }),
    ]);
    return { items, total, page, totalPages: Math.ceil(total / pageSize) };
  }
}
