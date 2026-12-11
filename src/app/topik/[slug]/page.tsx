import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTopicArchiveData } from "@/lib/queries";
import { PublicShell } from "@/components/layout/PublicShell";
import { CompactStoryCard } from "@/components/editorial/ArticleCard";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getTopicArchiveData(slug);
  if (!data) return { title: "Topik Tidak Ditemukan" };
  return {
    title: `Topik #${data.tag.name}`,
    description: `Berita terbaru bertopik ${data.tag.name} di Kowantara News.`,
  };
}

export default async function TopicArchivePage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getTopicArchiveData(slug);
  if (!data) notFound();
  const { tag, articles } = data;

  return (
    <PublicShell>
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[var(--border)] pb-7">
          <p className="editorial-kicker">Topik Pilihan</p>
          <h1 className="mt-1 font-serif text-4xl font-bold text-[var(--ink)]">
            #{tag.name}
          </h1>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {articles.map((article) => (
            <CompactStoryCard key={article.id} article={article} />
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
