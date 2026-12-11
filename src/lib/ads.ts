import { AdPosition } from "@prisma/client";
import { prisma } from "./prisma";
import { isStaticDemoMode } from "./demo-fallback";

export const AD_POSITIONS: Array<{
  value: AdPosition;
  label: string;
  sizeHint: string;
  description: string;
}> = [
  {
    value: "HEADER_LEADERBOARD",
    label: "Header Billboard",
    sizeHint: "970×200 px",
    description: "Banner billboard di bawah navigasi rubrik utama.",
  },
  {
    value: "HOME_SIDEBAR",
    label: "Beranda — Sidebar Kanan",
    sizeHint: "300×250 atau 300×600 px",
    description: "Tampil di bawah Pilihan Redaksi pada halaman utama.",
  },
  {
    value: "HOME_MID_BANNER",
    label: "Beranda — Tengah (Antar Grid)",
    sizeHint: "970×400 px",
    description: "Banner billboard penuh di antara grid 4 kolom dan grid 3 kolom beranda.",
  },
  {
    value: "ARTICLE_TOP",
    label: "Artikel — Atas Isi Berita",
    sizeHint: "728×90 px",
    description: "Banner tipis di atas paragraf pembuka artikel.",
  },
  {
    value: "ARTICLE_BOTTOM",
    label: "Artikel — Bawah Isi Berita",
    sizeHint: "728×90 atau 728×180 px",
    description: "Banner sponsor di bawah isi artikel sebelum Berita Terkait.",
  },
  {
    value: "CATEGORY_TOP",
    label: "Halaman Rubrik & Indeks",
    sizeHint: "970×200 px",
    description: "Banner billboard di bagian atas halaman rubrik dan indeks.",
  },
];

export async function getActiveAdsByPosition(position: AdPosition) {
  if (isStaticDemoMode()) return [];
  const now = new Date();
  try {
    return await prisma.adBanner.findMany({
      where: {
        position,
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  } catch {
    return [];
  }
}
