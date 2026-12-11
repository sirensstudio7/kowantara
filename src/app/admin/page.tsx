import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatIndonesianDate } from "@/lib/reading-time";
import {
  PenSquare,
  DownloadCloud,
  Star,
  SearchCheck,
  Megaphone,
  PlaySquare,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    publishedCount,
    draftCount,
    videoCount,
    unreadMsgCount,
    categoryCount,
    subscriberCount,
    redirectCount,
    mediaCount,
    recentArticles,
  ] = await Promise.all([
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.article.count({ where: { status: "DRAFT" } }),
    prisma.video.count({ where: { isPublished: true } }),
    prisma.contactMessage.count({ where: { isRead: false } }),
    prisma.category.count(),
    prisma.subscriber.count(),
    prisma.redirectRule.count({ where: { isActive: true } }),
    prisma.media.count(),
    prisma.article.findMany({
      orderBy: { updatedAt: "desc" },
      take: 8,
      include: {
        category: { select: { name: true } },
        author: { select: { name: true } },
      },
    }),
  ]);

  const stats = [
    { label: "Berita Terbit", value: publishedCount, href: "/admin/articles" },
    { label: "Draf Aktif", value: draftCount, href: "/admin/articles" },
    { label: "Video YouTube", value: videoCount, href: "/admin/videos" },
    { label: "Pesan Baru", value: unreadMsgCount, href: "/admin/messages" },
    { label: "Media WebP", value: mediaCount, href: "/admin/media" },
    { label: "Pelanggan", value: subscriberCount, href: "/admin/subscribers" },
    { label: "Redirect 301", value: redirectCount, href: "/admin/redirects" },
    { label: "Rubrik", value: categoryCount, href: "/admin/categories" },
  ];

  return (
    <AdminShell
      title="Ringkasan Redaksi"
      subtitle="Kelola berita, video YouTube, kurasi beranda Gazeta, dan pengaturan SEO Kowantara News."
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/admin/videos"
            className="inline-flex items-center gap-2 border border-[#111111] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#111111] hover:bg-[#f5f5f5]"
          >
            <PlaySquare className="h-3.5 w-3.5" /> Tambah Video
          </Link>
          <Link
            href="/admin/articles/new"
            className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:opacity-90"
          >
            <PenSquare className="h-3.5 w-3.5" /> Tulis Berita
          </Link>
        </div>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="border border-[#e5e5e5] bg-white p-5 transition-colors hover:border-[#111111]"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#737373]">
              {s.label}
            </p>
            <p className="mt-2 font-serif text-3xl font-bold text-[#111111]">
              {s.value}
            </p>
          </Link>
        ))}
      </div>

      {/* Quick Shortcuts */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/curation"
          className="flex items-start gap-3 border border-[#e5e5e5] bg-white p-5 hover:border-[#111111]"
        >
          <Star className="mt-0.5 h-5 w-5 text-[#111111]" />
          <div>
            <p className="font-semibold text-sm">Kurasi Beranda Gazeta</p>
            <p className="mt-0.5 text-xs text-[#737373]">
              Atur Berita Utama (Hero) & 4 Pilihan Redaksi di sidebar kanan.
            </p>
          </div>
        </Link>
        <Link
          href="/admin/videos"
          className="flex items-start gap-3 border border-[#e5e5e5] bg-white p-5 hover:border-[#111111]"
        >
          <PlaySquare className="mt-0.5 h-5 w-5 text-[#111111]" />
          <div>
            <p className="font-semibold text-sm">Video YouTube</p>
            <p className="mt-0.5 text-xs text-[#737373]">
              Input link YouTube untuk section Video Pilihan & halaman /video.
            </p>
          </div>
        </Link>
        <Link
          href="/admin/ads"
          className="flex items-start gap-3 border border-[#e5e5e5] bg-white p-5 hover:border-[#111111]"
        >
          <Megaphone className="mt-0.5 h-5 w-5 text-[#111111]" />
          <div>
            <p className="font-semibold text-sm">Iklan & Sponsor</p>
            <p className="mt-0.5 text-xs text-[#737373]">
              Kelola 6 slot banner Iklan Warteg & kode AdSense beserta klik.
            </p>
          </div>
        </Link>
        <Link
          href="/admin/settings/seo"
          className="flex items-start gap-3 border border-[#e5e5e5] bg-white p-5 hover:border-[#111111]"
        >
          <SearchCheck className="mt-0.5 h-5 w-5 text-[#111111]" />
          <div>
            <p className="font-semibold text-sm">Pengaturan SEO & Sitemap</p>
            <p className="mt-0.5 text-xs text-[#737373]">
              Meta global, Google Search Console, GA4, robots.txt & JSON-LD.
            </p>
          </div>
        </Link>
        <Link
          href="/admin/import"
          className="flex items-start gap-3 border border-[#e5e5e5] bg-white p-5 hover:border-[#111111]"
        >
          <DownloadCloud className="mt-0.5 h-5 w-5 text-[#111111]" />
          <div>
            <p className="font-semibold text-sm">Sinkronisasi kowantaranews.com</p>
            <p className="mt-0.5 text-xs text-[#737373]">
              Tarik berita, kategori, foto & buat Redirect 301 otomatis dari WordPress.
            </p>
          </div>
        </Link>
      </div>

      {/* Recent Articles */}
      <div className="mt-8 border border-[#e5e5e5] bg-white">
        <div className="flex items-center justify-between border-b border-[#e5e5e5] px-6 py-4">
          <h2 className="font-serif text-lg font-bold">Artikel Terbaru</h2>
          <Link
            href="/admin/articles"
            className="text-xs font-semibold uppercase tracking-[0.1em] text-[#525252] hover:text-[#111111]"
          >
            Semua Artikel →
          </Link>
        </div>

        <div className="divide-y divide-[#efefef]">
          {recentArticles.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between gap-4 px-6 py-3.5"
            >
              <div className="min-w-0">
                <Link
                  href={`/admin/articles/${a.id}/edit`}
                  className="font-serif text-base font-bold text-[#111111] hover:underline line-clamp-1"
                >
                  {a.title}
                </Link>
                <p className="mt-0.5 text-xs text-[#737373]">
                  {a.category.name} · {a.author.name} ·{" "}
                  {formatIndonesianDate(a.publishedAt || a.updatedAt)}
                  {a.isFeaturedHero ? " · ★ HERO" : ""}
                  {a.isEditorsPick ? " · ★ PILIHAN" : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                    a.status === "PUBLISHED"
                      ? "bg-emerald-50 text-emerald-800"
                      : a.status === "SCHEDULED"
                        ? "bg-blue-50 text-blue-800"
                        : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {a.status}
                </span>
                <Link
                  href={`/admin/articles/${a.id}/edit`}
                  className="border border-[#e5e5e5] px-3 py-1 text-xs font-medium hover:border-[#111111]"
                >
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
