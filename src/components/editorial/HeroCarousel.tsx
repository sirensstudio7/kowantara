"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { formatIndonesianDate, formatViewCount } from "@/lib/reading-time";

export interface HeroSlideItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  publishedAt: string | Date | null;
  createdAt: string | Date;
  readingTimeMin: number;
  viewCount: number;
  category: { id: string; name: string; slug: string };
  author: { id: string; name: string; slug: string; roleTitle: string | null };
  coverMedia: {
    id: string;
    url: string;
    cardUrl: string | null;
    thumbUrl: string | null;
    alt: string | null;
  } | null;
}

interface HeroCarouselProps {
  slides: HeroSlideItem[];
  intervalMs?: number;
}

export function HeroCarousel({ slides, intervalMs = 5500 }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasTransitioned, setHasTransitioned] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1) return;
    const timer = setInterval(() => {
      setHasTransitioned(true);
      setActiveIndex((prev) => (prev + 1) % count);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [count, intervalMs]);

  if (count === 0) return null;

  const active = slides[activeIndex] ?? slides[0];

  return (
    <div
      className="relative"
      aria-roledescription="carousel"
      aria-label="Berita Utama Pilihan"
    >
      <article className="group">
        <Link href={`/berita/${active.slug}`} className="block">
          {/* 1. Image slides horizontally first */}
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--surface)]">
            <div
              className="flex h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{ transform: `translateX(-${activeIndex * 100}%)` }}
            >
              {slides.map((slide, idx) => {
                const imgSrc = slide.coverMedia?.url || slide.coverMedia?.cardUrl;
                return (
                  <div
                    key={slide.id}
                    className="h-full w-full shrink-0 overflow-hidden"
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={slide.coverMedia?.alt || slide.title}
                        loading={idx === 0 ? "eager" : "lazy"}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-end bg-[var(--surface-elevated)] p-6">
                        <div className="border-l-2 border-[var(--ink)] pl-3">
                          <span className="editorial-kicker block">
                            {slide.category.name}
                          </span>
                          <span className="font-masthead text-2xl font-bold text-[var(--ink-muted)]">
                            Kowantara
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Title & editorial copy reveal right after the image glides */}
          <div key={active.id} className="mt-5">
            <span
              className={`editorial-kicker inline-block ${
                hasTransitioned ? "animate-hero-fade-reveal" : ""
              }`}
              style={hasTransitioned ? { animationDelay: "180ms" } : undefined}
            >
              {active.category.name}
            </span>

            <h1
              className={`mt-2 font-serif text-3xl font-bold leading-[1.08] tracking-[-0.02em] text-[var(--ink)] group-hover:underline decoration-1 underline-offset-4 sm:text-4xl lg:text-[3.1rem] ${
                hasTransitioned ? "animate-hero-title-reveal" : ""
              }`}
              style={hasTransitioned ? { animationDelay: "260ms" } : undefined}
            >
              {active.title}
            </h1>

            {active.excerpt && (
              <p
                className={`mt-4 max-w-2xl text-[15px] leading-[1.65] text-[var(--ink-secondary)] ${
                  hasTransitioned ? "animate-hero-fade-reveal" : ""
                }`}
                style={hasTransitioned ? { animationDelay: "380ms" } : undefined}
              >
                {active.excerpt}
              </p>
            )}

            <div
              className={`editorial-meta mt-4 flex flex-wrap items-center gap-2 ${
                hasTransitioned ? "animate-hero-fade-reveal" : ""
              }`}
              style={hasTransitioned ? { animationDelay: "460ms" } : undefined}
            >
              <span className="font-semibold text-[var(--ink)]">
                Oleh {active.author.name}
              </span>
              <span>/</span>
              <span>
                {formatIndonesianDate(active.publishedAt || active.createdAt)}
              </span>
              <span>/</span>
              <span>{active.readingTimeMin} MENIT</span>
              <span>/</span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3 w-3" />
                {formatViewCount(active.viewCount)}
              </span>
            </div>
          </div>
        </Link>
      </article>
    </div>
  );
}
