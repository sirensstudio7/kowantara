import type { Metadata } from "next";
import Link from "next/link";
import { getIndeksArchiveData } from "@/lib/queries";
import { PublicShell } from "@/components/layout/PublicShell";
import { CompactStoryCard } from "@/components/editorial/ArticleCard";
import { AdSlot } from "@/components/editorial/AdSlot";

export const metadata: Metadata = {
  title: "Indeks Berita",
  description: "Arsip lengkap seluruh berita terkini Kowantara News dari semua rubrik.",
};

interface PageProps {
  searchParams: Promise<{ page?: string; rubrik?: string }>;
}

export default async function IndeksPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1"));
  const activeRubrik = sp.rubrik || "";
  const pageSize = 16;

  const { categories, articles, totalPages } = await getIndeksArchiveData(
    activeRubrik,
    page,
    pageSize
  );

  return (
    <PublicShell showHeaderAd={false}>
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[var(--border)] pb-7">
          <p className="editorial-kicker">Arsip Kronologis</p>
          <h1 className="mt-1 font-serif text-4xl font-bold tracking-[-0.02em] text-[var(--ink)]">
            Indeks Kowantara
          </h1>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/indeks"
              className={`border px-3 py-1 text-xs font-medium ${
                !activeRubrik
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                  : "border-[var(--border)] text-[var(--ink-secondary)] hover:border-[var(--ink)]"
              }`}
            >
              Semua Rubrik
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/indeks?rubrik=${c.slug}`}
                className={`border px-3 py-1 text-xs font-medium ${
                  activeRubrik === c.slug
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                    : "border-[var(--border)] text-[var(--ink-secondary)] hover:border-[var(--ink)]"
                }`}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </header>

        <div className="border-b border-[var(--border)] py-6">
          <AdSlot position="CATEGORY_TOP" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {articles.map((article) => (
            <CompactStoryCard key={article.id} article={article} />
          ))}
        </div>

        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-3 border-t border-[var(--border)] pt-8">
            {page > 1 && (
              <Link
                href={`/indeks?${activeRubrik ? `rubrik=${activeRubrik}&` : ""}page=${page - 1}`}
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
                href={`/indeks?${activeRubrik ? `rubrik=${activeRubrik}&` : ""}page=${page + 1}`}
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
