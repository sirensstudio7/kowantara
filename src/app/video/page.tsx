import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { getPublishedVideos } from "@/lib/queries";
import { VideoSection } from "@/components/editorial/VideoSection";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Video & Kowantara TV",
  description:
    "Kumpulan liputan video, wawancara, dan dokumentasi Komunitas Warung Nusantara (Kowantara News).",
};

export default async function VideoArchivePage() {
  const videos = await getPublishedVideos(30);

  return (
    <PublicShell showHeaderAd={false}>
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[var(--border)] pb-6">
          <p className="editorial-kicker">Multimedia</p>
          <h1 className="mt-1 font-serif text-4xl font-bold tracking-[-0.02em] text-[var(--ink)] sm:text-5xl">
            Kowantara Video
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
            Liputan lapangan, wawancara eksklusif, dan dokumentasi kegiatan
            Komunitas Warung Nusantara dalam format video YouTube.
          </p>
        </header>

        <VideoSection videos={videos} showViewAll={false} />
      </div>
    </PublicShell>
  );
}
