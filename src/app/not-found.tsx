import Link from "next/link";
import { PublicShell } from "@/components/layout/PublicShell";

export default function NotFoundPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="editorial-kicker">404 — Halaman Tidak Ditemukan</p>
        <h1 className="mt-3 font-serif text-4xl font-bold text-[var(--ink)]">
          Berita atau halaman yang Anda cari tidak tersedia.
        </h1>
        <p className="mt-4 text-sm text-[var(--ink-secondary)]">
          Tautan mungkin telah berubah atau dipindahkan. Jelajahi berita terbaru
          kami di halaman utama atau melalui pencarian arsip.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link
            href="/"
            className="bg-[var(--ink)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--bg)]"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/indeks"
            className="border border-[var(--border)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink)]"
          >
            Indeks Berita
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
