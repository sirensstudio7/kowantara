import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStaticPageBySlug } from "@/lib/queries";
import { PublicShell } from "@/components/layout/PublicShell";
import { ContactForm } from "@/components/editorial/ContactForm";

export const revalidate = 120;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getStaticPageBySlug(slug);
  if (!page) return { title: "Halaman Tidak Ditemukan" };
  return {
    title: page.metaTitle || page.title,
    description: page.metaDescription || `${page.title} — Kowantara News`,
  };
}

export default async function StaticPressPage({ params }: PageProps) {
  const { slug } = await params;
  const page = await getStaticPageBySlug(slug);
  if (!page) notFound();

  return (
    <PublicShell>
      <article className="mx-auto max-w-[740px] px-4 py-12 sm:px-6">
        <header className="border-b border-[var(--border)] pb-6">
          <p className="editorial-kicker">Informasi Redaksi</p>
          <h1 className="mt-2 font-serif text-4xl font-bold tracking-[-0.02em] text-[var(--ink)]">
            {page.title}
          </h1>
        </header>
        <div
          className="editorial-prose mt-8"
          dangerouslySetInnerHTML={{ __html: page.contentHtml }}
        />
        {(page.slug === "kontak-kami" || page.slug === "kontak") && (
          <ContactForm />
        )}
      </article>
    </PublicShell>
  );
}
