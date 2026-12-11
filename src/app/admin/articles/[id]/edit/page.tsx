import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/seo";
import { ArticleStudio } from "@/components/editor/ArticleStudio";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [article, categories, authors, settings] = await Promise.all([
    prisma.article.findUnique({
      where: { id },
      include: {
        coverMedia: true,
        tags: { include: { tag: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ isPrimaryNav: "desc" }, { navOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.author.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    getSiteSettings(),
  ]);

  if (!article) notFound();

  return (
    <ArticleStudio
      categories={categories}
      authors={authors}
      siteUrl={settings.siteUrl}
      initial={{
        id: article.id,
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt || "",
        contentJson: article.contentJson,
        contentHtml: article.contentHtml,
        status: article.status,
        scheduledAt: article.scheduledAt
          ? article.scheduledAt.toISOString()
          : null,
        isFeaturedHero: article.isFeaturedHero,
        isEditorsPick: article.isEditorsPick,
        editorsPickOrder: article.editorsPickOrder,
        categoryId: article.categoryId,
        authorId: article.authorId,
        coverMedia: article.coverMedia,
        coverCaption: article.coverCaption || "",
        tags: article.tags.map((t) => t.tag.name),
        seo: {
          slug: article.slug,
          focusKeyword: article.focusKeyword || "",
          metaTitle: article.metaTitle || "",
          metaDescription: article.metaDescription || "",
          canonicalUrl: article.canonicalUrl || "",
          ogTitle: article.ogTitle || "",
          ogDescription: article.ogDescription || "",
          ogImageUrl: article.ogImageUrl || "",
          noIndex: article.noIndex,
          noFollow: article.noFollow,
        },
      }}
    />
  );
}
