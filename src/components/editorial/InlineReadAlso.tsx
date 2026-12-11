import Link from "next/link";
import type { ArticleCardData } from "@/lib/queries";

interface InlineReadAlsoProps {
  articles: ArticleCardData[];
  label?: string;
  variant?: "cards" | "index";
}

export function InlineReadAlso({
  articles,
  label = "Baca Juga",
  variant = "cards",
}: InlineReadAlsoProps) {
  if (articles.length === 0) return null;

  if (variant === "index") {
    const items = articles.slice(0, 2);
    return (
      <aside
        aria-label={label}
        className="mx-auto my-8 max-w-[700px] border-y border-[var(--border)] py-4"
      >
        <div className="mb-3 flex items-center gap-2.5">
          <span className="h-[2px] w-4 bg-[var(--ink)]" />
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--ink)]">
            {label}
          </span>
        </div>

        <ol className="divide-y divide-[var(--border)]">
          {items.map((item, idx) => (
            <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
              <Link
                href={`/berita/${item.slug}`}
                className="group flex items-baseline gap-3"
              >
                <span className="font-serif text-base font-normal tabular-nums text-[var(--ink-muted)] transition-colors group-hover:text-[var(--ink)]">
                  0{idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    {item.category.name} · {item.readingTimeMin} MENIT
                  </span>
                  <p className="mt-0.5 font-serif text-[20px] font-bold leading-[1.24] text-[var(--ink)] decoration-1 underline-offset-4 group-hover:underline">
                    {item.title}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </aside>
    );
  }

  const items = articles.slice(0, 3);

  return (
    <aside
      aria-label={label}
      className="mx-auto my-8 max-w-[700px] border-y border-[var(--border)] py-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="h-[2px] w-4 bg-[var(--accent)]" />
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
            {label}
          </span>
        </div>
        <span className="text-[9px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          Pilihan Redaksi
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {items.map((item) => {
          const thumb =
            item.coverMedia?.thumbUrl ||
            item.coverMedia?.cardUrl ||
            item.coverMedia?.url;

          return (
            <Link
              key={item.id}
              href={`/berita/${item.slug}`}
              className="group block"
            >
              {thumb && (
                <div className="mb-1.5 aspect-[16/10] w-full overflow-hidden bg-[var(--surface)]">
                  <img
                    src={thumb}
                    alt={item.coverMedia?.alt || item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
              )}
              <span className="block text-[9px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)]">
                {item.category.name}
              </span>
              <p className="mt-1 line-clamp-4 font-serif text-[17px] font-bold leading-[1.24] text-[var(--ink)] decoration-1 underline-offset-2 group-hover:underline">
                {item.title}
              </p>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
