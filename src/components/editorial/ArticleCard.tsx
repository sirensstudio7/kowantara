import Link from "next/link";
import { Eye } from "lucide-react";
import { ArticleCardData } from "@/lib/queries";
import { formatIndonesianDate, formatViewCount } from "@/lib/reading-time";

function EditorialImage({
  article,
  variant,
  aspectClass,
}: {
  article: ArticleCardData;
  variant: "full" | "card" | "thumb";
  aspectClass: string;
}) {
  const src =
    variant === "thumb"
      ? article.coverMedia?.thumbUrl || article.coverMedia?.cardUrl || article.coverMedia?.url
      : variant === "card"
        ? article.coverMedia?.cardUrl || article.coverMedia?.url
        : article.coverMedia?.url || article.coverMedia?.cardUrl;

  if (!src) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-[var(--surface-elevated)] ${aspectClass} flex items-end p-4`}
      >
        <div className="border-l-2 border-[var(--ink)] pl-3">
          <span className="editorial-kicker block">{article.category.name}</span>
          <span className="font-masthead text-lg font-bold text-[var(--ink-muted)]">
            Kowantara
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-[var(--surface)] ${aspectClass}`}>
      <img
        src={src}
        alt={article.coverMedia?.alt || article.title}
        loading={variant === "full" ? "eager" : "lazy"}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}

export function HeroArticleCard({ article }: { article: ArticleCardData }) {
  return (
    <article className="group">
      <Link href={`/berita/${article.slug}`} className="block">
        <EditorialImage
          article={article}
          variant="full"
          aspectClass="aspect-[16/10]"
        />
        <div className="mt-5">
          <span className="editorial-kicker">{article.category.name}</span>
          <h1 className="mt-2 font-serif text-3xl font-bold leading-[1.08] tracking-[-0.02em] text-[var(--ink)] group-hover:underline decoration-1 underline-offset-4 sm:text-4xl lg:text-[3.1rem]">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="mt-4 max-w-2xl text-[15px] leading-[1.65] text-[var(--ink-secondary)]">
              {article.excerpt}
            </p>
          )}
          <div className="editorial-meta mt-4 flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--ink)]">
              Oleh {article.author.name}
            </span>
            <span>/</span>
            <span>{formatIndonesianDate(article.publishedAt || article.createdAt)}</span>
            <span>/</span>
            <span>{article.readingTimeMin} MENIT</span>
            <span>/</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {formatViewCount(article.viewCount)}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function EditorsPickRow({ article }: { article: ArticleCardData }) {
  return (
    <article className="group border-b border-[var(--border)] py-3 first:pt-0 last:border-b-0 last:pb-0">
      <Link href={`/berita/${article.slug}`} className="flex items-start gap-3">
        <div className="w-[76px] shrink-0">
          <EditorialImage
            article={article}
            variant="thumb"
            aspectClass="aspect-square"
          />
        </div>
        <div className="min-w-0 flex-1">
          <span className="editorial-kicker block">{article.category.name}</span>
          <h3 className="mt-0.5 font-serif text-[15px] font-bold leading-[1.26] text-[var(--ink)] group-hover:underline decoration-1 underline-offset-2 line-clamp-3">
            {article.title}
          </h3>
          <p className="editorial-meta mt-1.5 flex items-center gap-1.5">
            <span>
              {formatIndonesianDate(article.publishedAt || article.createdAt)} /{" "}
              {article.readingTimeMin} MIN
            </span>
            <span>/</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-2.5 w-2.5" />
              {formatViewCount(article.viewCount)}
            </span>
          </p>
        </div>
      </Link>
    </article>
  );
}

export function CompactStoryCard({ article }: { article: ArticleCardData }) {
  return (
    <article className="group">
      <Link href={`/berita/${article.slug}`} className="block">
        <EditorialImage
          article={article}
          variant="card"
          aspectClass="aspect-[16/10]"
        />
        <span className="editorial-kicker mt-2.5 block">
          {article.category.name}
        </span>
        <h3 className="mt-1 font-serif text-[18px] font-bold leading-[1.24] tracking-[-0.01em] text-[var(--ink)] group-hover:underline decoration-1 underline-offset-2">
          {article.title}
        </h3>
        <p className="editorial-meta mt-1.5 flex items-center gap-1.5">
          <span>
            {formatIndonesianDate(article.publishedAt || article.createdAt)} /{" "}
            {article.readingTimeMin} MIN
          </span>
          <span>/</span>
          <span className="inline-flex items-center gap-1">
            <Eye className="h-2.5 w-2.5" />
            {formatViewCount(article.viewCount)}
          </span>
        </p>
      </Link>
    </article>
  );
}

export function FeatureStoryCard({ article }: { article: ArticleCardData }) {
  return (
    <article className="group">
      <Link href={`/berita/${article.slug}`} className="block">
        <EditorialImage
          article={article}
          variant="card"
          aspectClass="aspect-[4/3]"
        />
        <span className="editorial-kicker mt-3 block">
          {article.category.name}
        </span>
        <h3 className="mt-1 font-serif text-[21px] font-bold leading-[1.22] tracking-[-0.015em] text-[var(--ink)] group-hover:underline decoration-1 underline-offset-2">
          {article.title}
        </h3>
        <p className="editorial-meta mt-2 flex items-center gap-1.5">
          <span>
            {formatIndonesianDate(article.publishedAt || article.createdAt)} /{" "}
            {article.readingTimeMin} MIN
          </span>
          <span>/</span>
          <span className="inline-flex items-center gap-1">
            <Eye className="h-2.5 w-2.5" />
            {formatViewCount(article.viewCount)}
          </span>
        </p>
      </Link>
    </article>
  );
}

export function GazetteIndexRow({
  article,
  indexNumber,
}: {
  article: ArticleCardData;
  indexNumber: number;
}) {
  const num = String(indexNumber).padStart(2, "0");
  return (
    <article className="group border-b border-[var(--border)] py-3 first:pt-0 last:border-b-0 last:pb-0">
      <Link href={`/berita/${article.slug}`} className="flex items-start gap-3">
        <span className="font-serif text-xl font-normal text-[var(--ink-muted)] tabular-nums leading-none pt-0.5">
          {num}
        </span>
        <div className="min-w-0 flex-1">
          <span className="editorial-kicker block">{article.category.name}</span>
          <h3 className="mt-0.5 font-serif text-[16px] font-bold leading-[1.26] text-[var(--ink)] group-hover:underline decoration-1 underline-offset-2">
            {article.title}
          </h3>
          <p className="editorial-meta mt-1.5 flex items-center gap-1.5">
            <span>
              {formatIndonesianDate(article.publishedAt || article.createdAt)} /{" "}
              {article.readingTimeMin} MIN
            </span>
            <span>/</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-2.5 w-2.5" />
              {formatViewCount(article.viewCount)}
            </span>
          </p>
        </div>
      </Link>
    </article>
  );
}
