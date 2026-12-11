import Link from "next/link";
import { Eye, TrendingUp } from "lucide-react";
import { ArticleCardData } from "@/lib/queries";
import { formatViewCount } from "@/lib/reading-time";

export function MostReadStrip({ articles }: { articles: ArticleCardData[] }) {
  if (articles.length === 0) return null;

  return (
    <section
      aria-label="Berita Terpopuler"
      className="border-t border-[var(--border)] py-14 lg:py-16"
    >
      <div className="mb-5 flex items-baseline justify-between">
        <div>
          <p className="editorial-kicker inline-flex items-center gap-1.5 text-[var(--accent)]">
            <TrendingUp className="h-3 w-3" /> Terbanyak Dibaca
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold text-[var(--ink)]">
            Berita Terpopuler
          </h2>
        </div>
        <Link
          href="/indeks"
          className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          Indeks →
        </Link>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-y-0 sm:gap-x-5 sm:gap-y-5 lg:grid-cols-5 lg:gap-x-4">
        {articles.map((article, idx) => (
          <article
            key={article.id}
            className="group py-3 first:pt-0 last:pb-0 sm:border-l sm:border-[var(--border)] sm:py-0 sm:pl-4 sm:first:border-l-0 sm:first:pl-0"
          >
            <Link href={`/berita/${article.slug}`} className="block">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-2xl font-normal leading-none text-[var(--ink-muted)] tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="editorial-meta inline-flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {formatViewCount(article.viewCount)}
                </span>
              </div>
              <span className="editorial-kicker mt-2 block">
                {article.category.name}
              </span>
              <h3 className="mt-1 font-serif text-[16px] font-bold leading-[1.28] text-[var(--ink)] group-hover:underline decoration-1 underline-offset-2 line-clamp-3">
                {article.title}
              </h3>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
