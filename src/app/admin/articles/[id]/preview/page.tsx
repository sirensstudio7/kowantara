import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatIndonesianDate } from "@/lib/reading-time";
import { ArrowLeft, Eye } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminArticlePreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      category: true,
      author: true,
      coverMedia: true,
      tags: { include: { tag: true } },
    },
  });

  if (!article) notFound();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Sticky Preview Mode Banner */}
      <div className="sticky top-0 z-40 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-amber-950">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Eye className="h-4 w-4" />
            <span>
              MODE PRATINJAU ({article.status}) — Tampilan persis seperti halaman
              publik Kowantara News
            </span>
          </div>
          <Link
            href={`/admin/articles/${article.id}/edit`}
            className="inline-flex items-center gap-1.5 bg-[#111111] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Editor
          </Link>
        </div>
      </div>

      {/* Exact Gazeta/Medium Reading Layout */}
      <article className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <header className="mx-auto max-w-[740px]">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            <span className="text-[var(--accent)]">{article.category.name}</span>
            <span>•</span>
            <span>{article.readingTimeMin} MENIT BACA</span>
          </div>

          <h1 className="mt-4 font-serif text-3xl font-bold leading-[1.1] tracking-[-0.02em] text-[var(--ink)] sm:text-5xl">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="mt-5 font-serif text-xl leading-relaxed text-[var(--ink-secondary)]">
              {article.excerpt}
            </p>
          )}

          <div className="mt-6 border-y border-[var(--border)] py-4 text-xs">
            <p className="font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
              Oleh {article.author.name}
            </p>
            <p className="mt-0.5 text-[var(--ink-muted)]">
              {article.author.roleTitle ? `${article.author.roleTitle} · ` : ""}
              {article.publishedAt
                ? `Terbit ${formatIndonesianDate(article.publishedAt, "full")}`
                : "Belum diterbitkan (Draf)"}
            </p>
          </div>
        </header>

        {article.coverMedia?.url && (
          <figure className="mx-auto mt-9 max-w-[960px]">
            <div className="overflow-hidden bg-[var(--surface)]">
              <img
                src={article.coverMedia.url}
                alt={article.coverMedia.alt || article.title}
                className="max-h-[580px] w-full object-cover"
              />
            </div>
            {(article.coverCaption || article.coverMedia.caption) && (
              <figcaption className="mt-3 text-center text-xs text-[var(--ink-muted)]">
                {article.coverCaption || article.coverMedia.caption}
              </figcaption>
            )}
          </figure>
        )}

        <div
          className="editorial-prose mx-auto mt-10 max-w-[700px]"
          dangerouslySetInnerHTML={{ __html: article.contentHtml }}
        />

        {article.tags.length > 0 && (
          <div className="mx-auto mt-10 flex max-w-[700px] flex-wrap items-center gap-2 border-t border-[var(--border)] pt-6">
            <span className="editorial-kicker mr-1">Topik:</span>
            {article.tags.map(({ tag }) => (
              <span
                key={tag.id}
                className="border border-[var(--border)] px-3 py-1 text-xs text-[var(--ink-secondary)]"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
