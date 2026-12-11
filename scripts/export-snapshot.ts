import "dotenv/config";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "../src/lib/prisma";

async function main() {
  const [settings, categories, authors, tags, articles, staticPages, videos] =
    await Promise.all([
      prisma.siteSettings.findUnique({ where: { id: "global" } }),
      prisma.category.findMany({
        orderBy: [{ isPrimaryNav: "desc" }, { navOrder: "asc" }, { name: "asc" }],
      }),
      prisma.author.findMany({ orderBy: { name: "asc" } }),
      prisma.tag.findMany({ orderBy: { name: "asc" } }),
      prisma.article.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        include: {
          category: true,
          author: true,
          coverMedia: true,
          tags: { include: { tag: true } },
        },
      }),
      prisma.staticPage.findMany({
        where: { isPublished: true },
        orderBy: { footerOrder: "asc" },
      }),
      prisma.video.findMany({
        where: { isPublished: true },
        orderBy: [
          { isFeatured: "desc" },
          { sortOrder: "asc" },
          { publishedAt: "desc" },
        ],
      }),
    ]);

  const snapshot = {
    exportedAt: new Date().toISOString(),
    settings,
    categories,
    authors,
    tags,
    articles,
    staticPages,
    videos,
  };

  const outPath = path.join(process.cwd(), "src", "data", "demo-snapshot.json");
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(snapshot, null, 2), "utf-8");

  console.log(
    `Exported demo snapshot -> ${outPath} (${articles.length} articles, ${categories.length} categories, ${staticPages.length} pages, ${videos.length} videos)`
  );
}

main()
  .catch((err) => {
    console.error("Snapshot export failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
