import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/layout/PublicShell";
import { searchPublishedArticles } from "@/lib/queries";
import { CompactStoryCard } from "@/components/editorial/ArticleCard";

export const metadata: Metadata = {
  title: "Pencarian Berita",
  robots: { index: false, follow: true },
};

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default async function SearchPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const query = (sp.q || "").trim();
  const page = Math.max(1, Number(sp.page || "1"));

  const results = await searchPublishedArticles({
    query,
    page,
    pageSize: 12,
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[var(--border)] pb-7">
          <p className="editorial-kicker">Pencarian Arsip</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--ink)] sm:text-4xl">
            {query ? `Hasil pencarian untuk “${query}”` : "Cari Berita Kowantara"}
          </h1>

          <form action="/cari" method="GET" className="mt-6 flex max-w-xl gap-2">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Ketik kata kunci berita, tokoh, atau topik..."
              className="flex-1 border border-[var(--border)] bg-transparent px-4 py-2.5 font-serif text-base text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            />
            <button
              type="submit"
              className="bg-[var(--ink)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--bg)] hover:opacity-90"
            >
              Cari
            </button>
          </form>

          {query && (
            <p className="mt-3 text-xs text-[var(--ink-muted)]">
              Ditemukan {results.total} artikel yang cocok.
            </p>
          )}
        </header>

        {results.items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-serif text-xl text-[var(--ink-secondary)]">
              Tidak ditemukan berita yang sesuai dengan kata kunci tersebut.
            </p>
            <Link
              href="/indeks"
              className="mt-4 inline-block text-xs font-semibold uppercase tracking-[0.1em] underline"
            >
              Lihat seluruh indeks berita →
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            {results.items.map((article) => (
              <CompactStoryCard key={article.id} article={article} />
            ))}
          </div>
        )}

        {results.totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-3 border-t border-[var(--border)] pt-8">
            {page > 1 && (
              <Link
                href={`/cari?q=${encodeURIComponent(query)}&page=${page - 1}`}
                className="border border-[var(--border)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em]"
              >
                ← Sebelumnya
              </Link>
            )}
            <span className="text-xs text-[var(--ink-muted)]">
              Halaman {page} dari {results.totalPages}
            </span>
            {page < results.totalPages && (
              <Link
                href={`/cari?q=${encodeURIComponent(query)}&page=${page + 1}`}
                className="border border-[var(--border)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em]"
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
