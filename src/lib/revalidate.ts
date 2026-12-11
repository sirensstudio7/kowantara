import { revalidatePath, revalidateTag } from "next/cache";

export function revalidatePublicSite(extraPaths: string[] = []) {
  try {
    revalidateTag("site-settings");
    revalidatePath("/");
    revalidatePath("/indeks");
    revalidatePath("/video");
    revalidatePath("/sitemap.xml");
    revalidatePath("/news-sitemap.xml");
    revalidatePath("/rss.xml");
    revalidatePath("/robots.txt");
    for (const p of extraPaths) {
      revalidatePath(p);
    }
  } catch {
    // Safe no-op outside request lifecycle (e.g. CLI scripts)
  }
}
