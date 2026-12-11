import Link from "next/link";
import { AdPosition } from "@prisma/client";
import { getActiveAdsByPosition } from "@/lib/ads";
import { AdImpressionTracker } from "./AdImpressionTracker";

const SLOT_PLACEHOLDER_META: Record<
  AdPosition,
  { label: string; size: string; boxClass: string; imgMaxHeightClass: string }
> = {
  HEADER_LEADERBOARD: {
    label: "Header Billboard",
    size: "970 × 200 px",
    boxClass: "w-full min-h-[110px] md:min-h-[200px]",
    imgMaxHeightClass: "max-h-[110px] md:max-h-[200px]",
  },
  HOME_SIDEBAR: {
    label: "Sidebar Beranda",
    size: "300 × 250 px",
    boxClass: "w-full min-h-[250px]",
    imgMaxHeightClass: "max-h-[250px]",
  },
  HOME_MID_BANNER: {
    label: "Banner Tengah Beranda",
    size: "970 × 400 px",
    boxClass: "w-full min-h-[220px] md:min-h-[400px]",
    imgMaxHeightClass: "max-h-[220px] md:max-h-[400px]",
  },
  ARTICLE_TOP: {
    label: "Atas Artikel",
    size: "728 × 90 px",
    boxClass: "w-full min-h-[90px]",
    imgMaxHeightClass: "max-h-[120px]",
  },
  ARTICLE_BOTTOM: {
    label: "Bawah Artikel",
    size: "728 × 120 px",
    boxClass: "w-full min-h-[120px]",
    imgMaxHeightClass: "max-h-[160px]",
  },
  CATEGORY_TOP: {
    label: "Atas Halaman Rubrik",
    size: "970 × 200 px",
    boxClass: "w-full min-h-[110px] md:min-h-[200px]",
    imgMaxHeightClass: "max-h-[110px] md:max-h-[200px]",
  },
};

interface AdSlotProps {
  position: AdPosition;
  className?: string;
}

export async function AdSlot({ position, className = "" }: AdSlotProps) {
  const ads = await getActiveAdsByPosition(position);
  const meta = SLOT_PLACEHOLDER_META[position];

  if (ads.length === 0) {
    return (
      <div
        aria-label={`Ruang Iklan ${meta.label}`}
        className={`w-full ${className}`}
        data-ad-position={position}
      >
        <Link
          href="/iklan"
          className={`group flex w-full flex-col items-center justify-center border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-5 text-center transition-colors hover:border-[var(--ink)] ${meta.boxClass}`}
        >
          <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Ruang Iklan · {meta.label}
          </span>
          <span className="mt-1 font-serif text-base font-semibold text-[var(--ink-secondary)] group-hover:text-[var(--ink)]">
            Pasang Iklan di Kowantara News ({meta.size})
          </span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] underline underline-offset-4 group-hover:text-[var(--ink)]">
            Info Pemasangan Iklan →
          </span>
        </Link>
      </div>
    );
  }

  return (
    <div
      aria-label="Ruang Iklan"
      className={`w-full ${className}`}
      data-ad-position={position}
    >
      <div className="space-y-4">
        {ads.map((ad) => (
          <AdImpressionTracker key={ad.id} adId={ad.id}>
            <div className="flex w-full flex-col items-center border border-[var(--border)] bg-[var(--surface)] px-3 py-3">
              <span className="mb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Iklan · Sponsor
              </span>

              {ad.format === "HTML_CODE" && ad.htmlCode ? (
                <div
                  className="w-full overflow-hidden text-center"
                  dangerouslySetInnerHTML={{ __html: ad.htmlCode }}
                />
              ) : ad.imageUrl ? (
                ad.targetUrl ? (
                  <a
                    href={`/api/ads/${ad.id}/click`}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="block max-w-full overflow-hidden transition-opacity hover:opacity-95"
                  >
                    <img
                      src={ad.imageUrl}
                      alt={ad.altText || ad.name}
                      loading="lazy"
                      className={`mx-auto w-auto max-w-full object-contain ${meta.imgMaxHeightClass}`}
                    />
                  </a>
                ) : (
                  <img
                    src={ad.imageUrl}
                    alt={ad.altText || ad.name}
                    loading="lazy"
                    className={`mx-auto w-auto max-w-full object-contain ${meta.imgMaxHeightClass}`}
                  />
                )
              ) : null}
            </div>
          </AdImpressionTracker>
        ))}
      </div>
    </div>
  );
}
