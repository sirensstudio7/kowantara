import Link from "next/link";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  getHomepageData,
  getPublishedVideos,
  getMostReadArticles,
  getCategoryDirectoryCards,
} from "@/lib/queries";
import {
  EditorsPickRow,
  CompactStoryCard,
  FeatureStoryCard,
  GazetteIndexRow,
} from "@/components/editorial/ArticleCard";
import { HeroCarousel } from "@/components/editorial/HeroCarousel";
import { AdSlot } from "@/components/editorial/AdSlot";
import { VideoSection } from "@/components/editorial/VideoSection";
import { MostReadStrip } from "@/components/editorial/MostReadStrip";
import { CategoryDirectorySection } from "@/components/editorial/CategoryDirectorySection";

export const revalidate = 60;

export default async function HomePage() {
  const [
    {
      heroSlides,
      editorsPicks,
      fourColGrid,
      threeColGrid,
      showcaseGrid,
      indexList,
    },
    videos,
    mostRead,
    categoryDirectory,
  ] = await Promise.all([
    getHomepageData(),
    getPublishedVideos(5),
    getMostReadArticles(5),
    getCategoryDirectoryCards(8),
  ]);

  return (
    <PublicShell>
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* SECTION 1: Gazeta Above-the-Fold Hero Carousel (8 cols) + Editor's Picks (4 cols) */}
        {heroSlides.length > 0 ? (
          <section className="grid grid-cols-1 gap-4 py-10 lg:grid-cols-12 lg:gap-4 lg:py-14">
            <div className="lg:col-span-8">
              <HeroCarousel slides={heroSlides} />
            </div>

            <aside className="border-t border-[var(--border)] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
              <div className="mb-3.5">
                <p className="editorial-kicker">Kurasi Redaksi</p>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-[var(--ink)]">
                  Pilihan Redaksi
                </h2>
              </div>
              <div>
                {editorsPicks.map((article) => (
                  <EditorsPickRow key={article.id} article={article} />
                ))}
              </div>
              <div className="mt-5 border-t border-[var(--border)] pt-5">
                <AdSlot position="HOME_SIDEBAR" />
              </div>
            </aside>
          </section>
        ) : (
          <section className="py-20 text-center">
            <h1 className="font-serif text-3xl font-bold">
              Belum ada berita terbit.
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Berita terbaru Kowantara News akan segera tayang di sini.
            </p>
          </section>
        )}

        {/* SECTION 2: Berita Terbaru (Latest News 4-Column Grid) */}
        {fourColGrid.length > 0 && (
          <section className="border-t border-[var(--border)] py-14 lg:py-16">
            <div className="mb-4 flex items-baseline justify-between">
              <div>
                <p className="editorial-kicker">Terkini</p>
                <h2 className="mt-0.5 font-serif text-2xl font-bold text-[var(--ink)]">
                  Berita Terbaru
                </h2>
              </div>
              <Link
                href="/indeks"
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                Semua Berita →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
              {fourColGrid.map((article) => (
                <CompactStoryCard key={article.id} article={article} />
              ))}
            </div>
          </section>
        )}

        {/* Editorial Mid-Page Sponsor Slot */}
        <section className="border-t border-[var(--border)] py-14 lg:py-16">
          <AdSlot position="HOME_MID_BANNER" />
        </section>

        {/* SECTION 3: 3-Column Feature Story Grid */}
        {threeColGrid.length > 0 && (
          <section className="border-t border-[var(--border)] py-14 lg:py-16">
            <div className="grid grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-3">
              {threeColGrid.map((article) => (
                <FeatureStoryCard key={article.id} article={article} />
              ))}
            </div>
          </section>
        )}

        {/* SECTION 3.2: Berita Terpopuler (Most Read) */}
        <MostReadStrip articles={mostRead} />

        {/* SECTION 3.4: Jelajahi Kanal (Category Cards Directory) */}
        <CategoryDirectorySection categories={categoryDirectory.featured} />

        {/* SECTION 3.5: Kowantara TV — YouTube Video Section */}
        <VideoSection videos={videos} />

        {/* SECTION 4: Gazette Index (Left numbered 01-05) + 2x2 Visual Showcase (Right) */}
        {(indexList.length > 0 || showcaseGrid.length > 0) && (
          <section className="border-t border-[var(--border)] py-14 pb-16 lg:py-16 lg:pb-20">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
              {/* Left: Numbered Gazette Index */}
              <div className="lg:col-span-4">
                <div className="mb-3 flex items-baseline justify-between border-b border-[var(--border)] pb-2">
                  <div>
                    <p className="editorial-kicker">Terkini</p>
                    <h2 className="mt-0.5 font-serif text-2xl font-bold text-[var(--ink)]">
                      Indeks Kowantara
                    </h2>
                  </div>
                  <Link
                    href="/indeks"
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    Lihat Semua
                  </Link>
                </div>

                <div>
                  {indexList.map((article, idx) => (
                    <GazetteIndexRow
                      key={article.id}
                      article={article}
                      indexNumber={idx + 1}
                    />
                  ))}
                </div>
              </div>

              {/* Right: 2x2 Visual Card Grid */}
              <div className="lg:col-span-8">
                <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">
                  {showcaseGrid.map((article) => (
                    <FeatureStoryCard key={article.id} article={article} />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </PublicShell>
  );
}
