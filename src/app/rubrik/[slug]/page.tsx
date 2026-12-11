import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryArchiveData } from "@/lib/queries";
import { getSiteSettings, getCanonicalBase } from "@/lib/seo";
import { PublicShell } from "@/components/layout/PublicShell";
import { FeatureStoryCard } from "@/components/editorial/ArticleCard";
import { AdSlot } from "@/components/editorial/AdSlot";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    getCategoryArchiveData(slug, 1, 1),
    getSiteSettings(),
  ]);
  if (!data) return { title: "Rubrik Tidak Ditemukan" };
  const { category } = data;

  const base = getCanonicalBase(settings.siteUrl);
  return {
    title: category.metaTitle || `Berita ${category.name}`,
    description:
      category.metaDescription ||
      category.description ||
      `Berita terkini rubrik ${category.name} di ${settings.siteName}.`,
    alternates: { canonical: `${base}/rubrik/${category.slug}` },
  };
}

export default async function CategoryArchivePage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1"));
  const pageSize = 12;

  const data = await getCategoryArchiveData(slug, page, pageSize);
  if (!data) notFound();
  const { category, articles, totalPages } = data;

  return (
    <PublicShell showHeaderAd={false}>
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[var(--border)] pb-7">
          <p className="editorial-kicker">Rubrik</p>
          <h1 className="mt-1 font-serif text-4xl font-bold tracking-[-0.02em] text-[var(--ink)] sm:text-5xl">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-3 max-w-2xl text-base text-[var(--ink-secondary)]">
              {category.description}
            </p>
          )}
        </header>

        <div className="border-b border-[var(--border)] py-6">
          <AdSlot position="CATEGORY_TOP" />
        </div>

        {articles.length === 0 ? (
          <p className="py-16 text-center text-sm text-[var(--ink-muted)]">
            Belum ada berita terbit di rubrik {category.name}.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-3">
            {articles.map((article) => (
              <FeatureStoryCard key={article.id} article={article} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-3 border-t border-[var(--border)] pt-8">
            {page > 1 && (
              <Link
                href={`/rubrik/${category.slug}?page=${page - 1}`}
                className="border border-[var(--border)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] hover:border-[var(--ink)]"
              >
                ← Sebelumnya
              </Link>
            )}
            <span className="text-xs text-[var(--ink-muted)]">
              Halaman {page} dari {totalPages}
            </span>
            {page < totalPages && (
              <Link
                href={`/rubrik/${category.slug}?page=${page + 1}`}
                className="border border-[var(--border)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] hover:border-[var(--ink)]"
              >
                Berikutnya →
              </Link>
            )}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
