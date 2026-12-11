import "dotenv/config";
import { importFromWordPress } from "../src/lib/wp-importer";
import { prisma } from "../src/lib/prisma";

async function main() {
  const sourceUrl = process.env.WP_SOURCE_URL || "https://kowantaranews.com";
  const maxPosts = Number(process.env.WP_IMPORT_LIMIT || 30);

  console.log(`Mengimpor konten dari ${sourceUrl} (maks. ${maxPosts} artikel)...`);
  const summary = await importFromWordPress({
    sourceUrl,
    maxPosts,
    downloadMedia: true,
  });

  console.log("\n=== Ringkasan Impor WordPress ===");
  console.log(`Sumber          : ${summary.sourceUrl}`);
  console.log(`Kategori        : ${summary.categoriesImported}`);
  console.log(`Penulis         : ${summary.authorsImported}`);
  console.log(`Artikel         : ${summary.articlesImported}`);
  console.log(`Gambar WebP     : ${summary.mediaDownloaded}`);
  console.log(`Halaman Statis  : ${summary.pagesImported}`);
  console.log(`Redirect 301    : ${summary.redirectsCreated}`);

  if (summary.errors.length > 0) {
    console.warn(`\nCatatan/Error (${summary.errors.length}):`);
    for (const e of summary.errors.slice(0, 15)) {
      console.warn(` - ${e}`);
    }
  }
}

main()
  .catch((err) => {
    console.error("Impor gagal:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
