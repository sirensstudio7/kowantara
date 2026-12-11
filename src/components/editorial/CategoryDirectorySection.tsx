import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CategoryDirectoryCard } from "@/lib/queries";

interface CategoryDirectorySectionProps {
  categories: CategoryDirectoryCard[];
}

export function CategoryDirectorySection({
  categories,
}: CategoryDirectorySectionProps) {
  if (categories.length === 0) return null;

  return (
    <section className="border-t border-[var(--border)] py-14 lg:py-16">
      <div className="mb-5 flex items-baseline justify-between">
        <div>
          <p className="editorial-kicker">Rubrik Berita</p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold text-[var(--ink)]">
            Jelajahi Kanal
          </h2>
        </div>
        <Link
          href="/indeks"
          className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          Indeks Lengkap →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/rubrik/${cat.slug}`}
            className="group flex min-h-[92px] min-w-0 flex-col justify-between overflow-hidden border border-[var(--border)] bg-[var(--bg)] p-3 transition-colors duration-200 hover:border-[var(--ink)] hover:bg-[var(--ink)] sm:min-h-[136px] sm:p-5 lg:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] transition-colors group-hover:text-[var(--bg)]/70 sm:text-[10px]">
                {cat.articleCount} Berita
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--bg)] sm:h-5 sm:w-5" />
            </div>

            <h3 className="mt-3 break-words font-serif text-[15px] font-bold leading-[1.15] tracking-[-0.015em] text-[var(--ink)] transition-colors group-hover:text-[var(--bg)] sm:mt-6 sm:text-2xl lg:text-[26px]">
              {cat.name}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}
