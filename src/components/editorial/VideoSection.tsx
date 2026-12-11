"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Play, Tv } from "lucide-react";
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "@/lib/youtube";
import { formatIndonesianDate } from "@/lib/reading-time";

export interface PublicVideoItem {
  id: string;
  title: string;
  slug: string;
  youtubeUrl: string;
  youtubeId: string;
  description: string | null;
  categoryLabel: string;
  duration: string | null;
  isFeatured: boolean;
  publishedAt: string | Date;
}

interface VideoSectionProps {
  videos: PublicVideoItem[];
  showViewAll?: boolean;
}

export function VideoSection({
  videos,
  showViewAll = true,
}: VideoSectionProps) {
  const [activeId, setActiveId] = useState<string>(videos[0]?.id ?? "");
  const [isPlaying, setIsPlaying] = useState(false);

  if (videos.length === 0) {
    return (
      <section className="border-t border-[var(--border)] py-14 lg:py-16">
        <div className="mb-4 flex items-baseline justify-between">
          <div>
            <p className="editorial-kicker">Kowantara TV</p>
            <h2 className="mt-0.5 font-serif text-2xl font-bold text-[var(--ink)]">
              Video Pilihan
            </h2>
          </div>
          {showViewAll && (
            <Link
              href="/video"
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              Semua Video
            </Link>
          )}
        </div>
        <div className="flex aspect-video w-full flex-col items-center justify-center border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 text-center">
          <Tv className="h-6 w-6 text-[var(--ink-muted)]" />
          <p className="mt-2 font-serif text-lg font-bold text-[var(--ink)]">
            Belum ada video YouTube terbit
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Liputan video Kowantara TV akan segera tayang di sini.
          </p>
        </div>
      </section>
    );
  }

  const activeVideo = videos.find((v) => v.id === activeId) ?? videos[0];
  const playlist = videos.filter((v) => v.id !== activeVideo.id).slice(0, 4);

  const handleSelectVideo = (id: string) => {
    setActiveId(id);
    setIsPlaying(true);
  };

  return (
    <section className="border-t border-[var(--border)] py-14 lg:py-16">
      {/* Section Header */}
      <div className="mb-5 flex items-baseline justify-between">
        <div>
          <p className="editorial-kicker">Kowantara TV</p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold text-[var(--ink)]">
            Video Pilihan
          </h2>
        </div>
        {showViewAll && (
          <Link
            href="/video"
            className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            Lihat Semua →
          </Link>
        )}
      </div>

      {/* Gazeta Cinema Split (8 cols Player + 4 cols Playlist) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Active 16:9 Player */}
        <div className={playlist.length > 0 ? "lg:col-span-8" : "lg:col-span-12"}>
          <div className="relative aspect-video w-full overflow-hidden bg-[#0a0a0a]">
            {isPlaying ? (
              <iframe
                key={activeVideo.youtubeId}
                src={getYouTubeEmbedUrl(activeVideo.youtubeId, true)}
                title={activeVideo.title}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsPlaying(true)}
                className="group relative block h-full w-full text-left"
                aria-label={`Putar video: ${activeVideo.title}`}
              >
                <img
                  src={getYouTubeThumbnailUrl(activeVideo.youtubeId, "hq")}
                  alt={activeVideo.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/35" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-[#111111] shadow-xl transition-transform group-hover:scale-110">
                    <Play className="ml-1 h-6 w-6 fill-current" />
                  </span>
                </div>
                {activeVideo.duration && (
                  <span className="absolute bottom-3 right-3 bg-black/80 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-white">
                    {activeVideo.duration}
                  </span>
                )}
              </button>
            )}
          </div>

          <div className="mt-3.5">
            <div className="flex items-center gap-2">
              <span className="editorial-kicker text-[var(--accent)]">
                {activeVideo.categoryLabel}
              </span>
              <span className="editorial-meta">·</span>
              <span className="editorial-meta">
                {formatIndonesianDate(activeVideo.publishedAt)}
              </span>
            </div>
            <h3 className="mt-1 font-serif text-2xl font-bold leading-snug text-[var(--ink)] sm:text-[1.75rem]">
              {activeVideo.title}
            </h3>
            {activeVideo.description && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                {activeVideo.description}
              </p>
            )}
          </div>
        </div>

        {/* Right Playlist Rail */}
        {playlist.length > 0 && (
          <aside className="border-t border-[var(--border)] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <p className="editorial-kicker mb-3">Daftar Putar Berikutnya</p>
            <div className="divide-y divide-[var(--border)]">
              {playlist.map((vid) => (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => handleSelectVideo(vid.id)}
                  className="group flex w-full items-start gap-3 py-3 text-left first:pt-0 last:pb-0"
                >
                  <div className="relative aspect-video w-28 shrink-0 overflow-hidden bg-[#111111]">
                    <img
                      src={getYouTubeThumbnailUrl(vid.youtubeId, "hq")}
                      alt={vid.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#111111]">
                        <Play className="ml-0.5 h-3 w-3 fill-current" />
                      </span>
                    </span>
                    {vid.duration && (
                      <span className="absolute bottom-1 right-1 bg-black/80 px-1 py-0.5 text-[9px] font-semibold text-white">
                        {vid.duration}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="editorial-kicker block">
                      {vid.categoryLabel}
                    </span>
                    <h4 className="mt-0.5 font-serif text-[15px] font-bold leading-[1.26] text-[var(--ink)] group-hover:underline line-clamp-2">
                      {vid.title}
                    </h4>
                    <p className="editorial-meta mt-1">
                      {formatIndonesianDate(vid.publishedAt)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
