"use client";

import React, { useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { DownloadCloud, Loader2, CheckCircle2 } from "lucide-react";

interface ImportSummary {
  sourceUrl: string;
  categoriesImported: number;
  authorsImported: number;
  articlesImported: number;
  mediaDownloaded: number;
  pagesImported: number;
  redirectsCreated: number;
  errors: string[];
}

export default function AdminImportWpPage() {
  const [sourceUrl, setSourceUrl] = useState("https://kowantaranews.com");
  const [maxPosts, setMaxPosts] = useState(30);
  const [downloadMedia, setDownloadMedia] = useState(true);
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState("");

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError("");
    setSummary(null);
    try {
      const res = await fetch("/api/admin/import-wp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceUrl, maxPosts, downloadMedia }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impor gagal");
      } else {
        setSummary(data.summary);
      }
    } catch {
      setError("Gagal menjalankan sinkronisasi.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <AdminShell
      title="Impor & Sinkronisasi WordPress"
      subtitle="Tarik berita, rubrik, foto utama (konversi otomatis WebP), halaman pers, dan buat Redirect 301 langsung dari kowantaranews.com."
    >
      <div className="max-w-2xl space-y-6">
        <form
          onSubmit={handleRun}
          className="space-y-4 border border-[#e5e5e5] bg-white p-6"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold">
              URL Sumber WordPress
            </label>
            <input
              type="url"
              required
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Jumlah Artikel Terbaru (maks. 50)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={maxPosts}
              onChange={(e) => setMaxPosts(Number(e.target.value) || 20)}
              className="w-32 border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={downloadMedia}
              onChange={(e) => setDownloadMedia(e.target.checked)}
            />
            Unduh foto utama ke server lokal & konversi otomatis ke WebP
          </label>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center gap-2 bg-[#111111] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:opacity-90 disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <DownloadCloud className="h-4 w-4" />
            )}
            {running ? "Sedang Mengimpor..." : "Mulai Sinkronisasi WordPress"}
          </button>
        </form>

        {summary && (
          <div className="border border-emerald-200 bg-emerald-50 p-6">
            <div className="flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="h-5 w-5" />
              <h3 className="font-serif text-lg font-bold">
                Sinkronisasi Selesai
              </h3>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-emerald-700">Kategori</dt>
                <dd className="text-lg font-bold">{summary.categoriesImported}</dd>
              </div>
              <div>
                <dt className="text-emerald-700">Artikel</dt>
                <dd className="text-lg font-bold">{summary.articlesImported}</dd>
              </div>
              <div>
                <dt className="text-emerald-700">Gambar WebP</dt>
                <dd className="text-lg font-bold">{summary.mediaDownloaded}</dd>
              </div>
              <div>
                <dt className="text-emerald-700">Halaman Statis</dt>
                <dd className="text-lg font-bold">{summary.pagesImported}</dd>
              </div>
              <div>
                <dt className="text-emerald-700">Redirect 301</dt>
                <dd className="text-lg font-bold">{summary.redirectsCreated}</dd>
              </div>
            </dl>
            {summary.errors.length > 0 && (
              <div className="mt-4 border-t border-emerald-200 pt-3 text-xs text-amber-900">
                <p className="font-semibold">Catatan ({summary.errors.length}):</p>
                <ul className="mt-1 list-disc pl-4">
                  {summary.errors.slice(0, 5).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
