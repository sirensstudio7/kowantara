import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAuthorArchiveData } from "@/lib/queries";
import { PublicShell } from "@/components/layout/PublicShell";
import { FeatureStoryCard } from "@/components/editorial/ArticleCard";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getAuthorArchiveData(slug);
  if (!data) return { title: "Penulis Tidak Ditemukan" };
  return {
    title: `Artikel oleh ${data.author.name}`,
    description:
      data.author.bio ||
      `Kumpulan laporan dan tulisan oleh ${data.author.name} di Kowantara News.`,
  };
}

export default async function AuthorArchivePage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getAuthorArchiveData(slug);
  if (!data) notFound();
  const { author, articles } = data;

  return (
    <PublicShell>
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[var(--border)] pb-7">
          <p className="editorial-kicker">
            {author.roleTitle || "Penulis & Redaksi"}
          </p>
          <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--ink)]">
            {author.name}
          </h1>
          {author.bio && (
            <p className="mt-3 max-w-2xl text-base text-[var(--ink-secondary)]">
              {author.bio}
            </p>
          )}
        </header>

        <div className="mt-6 grid grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-3">
          {articles.map((article) => (
            <FeatureStoryCard key={article.id} article={article} />
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
