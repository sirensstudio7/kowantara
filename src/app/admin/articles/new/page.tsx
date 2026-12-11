import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/seo";
import { ArticleStudio } from "@/components/editor/ArticleStudio";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const [categories, authors, settings] = await Promise.all([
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

  return (
    <ArticleStudio
      categories={categories}
      authors={authors}
      siteUrl={settings.siteUrl}
      initial={{
        title: "",
        slug: "",
        excerpt: "",
        contentJson: { type: "doc", content: [{ type: "paragraph" }] },
        contentHtml: "",
        status: "DRAFT",
        isFeaturedHero: false,
        isEditorsPick: false,
        editorsPickOrder: 1,
        categoryId: categories[0]?.id || "",
        authorId: authors[0]?.id || "",
        coverMedia: null,
        coverCaption: "",
        tags: [],
        seo: {
          slug: "",
          focusKeyword: "",
          metaTitle: "",
          metaDescription: "",
          canonicalUrl: "",
          ogTitle: "",
          ogDescription: "",
          ogImageUrl: "",
          noIndex: false,
          noFollow: false,
        },
      }}
    />
  );
}
