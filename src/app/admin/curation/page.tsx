"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Star, ArrowUp, ArrowDown, Save, Loader2, Check, X } from "lucide-react";

interface CurationArticle {
  id: string;
  title: string;
  category: { name: string };
  coverMedia?: { thumbUrl?: string | null; url: string } | null;
}

export default function AdminCurationPage() {
  const [articles, setArticles] = useState<CurationArticle[]>([]);
  const [featuredHeroIds, setFeaturedHeroIds] = useState<string[]>([]);
  const [editorsPickIds, setEditorsPickIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/admin/curation")
      .then((r) => r.json())
      .then((data) => {
        setArticles(data.articles || []);
        setFeaturedHeroIds(
          data.featuredHeroIds ||
            (data.featuredHeroId ? [data.featuredHeroId] : [])
        );
        setEditorsPickIds(data.editorsPickIds || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleHero = (id: string) => {
    setFeaturedHeroIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const togglePick = (id: string) => {
    setEditorsPickIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const movePick = (idx: number, dir: -1 | 1) => {
    setEditorsPickIds((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/curation", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featuredHeroIds, editorsPickIds }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  const articleMap = new Map(articles.map((a) => [a.id, a]));

  return (
    <AdminShell
      title="Kurasi Beranda Gazeta"
      subtitle="Pilih hingga 4 Berita Utama untuk Carousel Hero otomatis dan susun 4 artikel Pilihan Redaksi di kolom kanan."
      actions={
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {saved ? "Tersimpan!" : "Simpan Kurasi"}
        </button>
      }
    >
      {loading ? (
        <div className="py-16 text-center text-xs text-[#737373]">Memuat...</div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Selected Slots Preview */}
          <div className="space-y-6 lg:col-span-5">
            <div className="border border-[#e5e5e5] bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#737373]">
                1. Carousel Berita Utama / Hero ({featuredHeroIds.length}/4)
              </p>
              <div className="mt-3 space-y-2">
                {featuredHeroIds.length === 0 ? (
                  <p className="text-xs text-[#737373]">
                    Otomatis menampilkan 4 berita terbit terbaru sebagai
                    carousel.
                  </p>
                ) : (
                  featuredHeroIds.map((id, idx) => {
                    const art = articleMap.get(id);
                    if (!art) return null;
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-2 border-l-4 border-[#111111] bg-[#fafafa] p-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#737373]">
                            Slide {idx + 1} · {art.category.name}
                          </span>
                          <p className="truncate font-serif text-sm font-bold">
                            {art.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleHero(id)}
                          className="p-1 text-[#737373] hover:text-red-600"
                          title="Hapus dari carousel"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="border border-[#e5e5e5] bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#737373]">
                2. Urutan Pilihan Redaksi ({editorsPickIds.length}/4)
              </p>
              <div className="mt-3 space-y-2">
                {editorsPickIds.length === 0 ? (
                  <p className="text-xs text-[#737373]">
                    Pilih hingga 4 artikel dari daftar di sebelah kanan.
                  </p>
                ) : (
                  editorsPickIds.map((id, idx) => {
                    const art = articleMap.get(id);
                    if (!art) return null;
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-2 border border-[#e5e5e5] bg-[#fafafa] p-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-[#737373]">
                            #{idx + 1} · {art.category.name}
                          </span>
                          <p className="truncate font-serif text-sm font-bold">
                            {art.title}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => movePick(idx, -1)}
                            disabled={idx === 0}
                            className="border border-[#e5e5e5] bg-white p-1 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePick(idx, 1)}
                            disabled={idx === editorsPickIds.length - 1}
                            className="border border-[#e5e5e5] bg-white p-1 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* All Published Articles */}
          <div className="border border-[#e5e5e5] bg-white lg:col-span-7">
            <div className="border-b border-[#e5e5e5] px-5 py-3.5">
              <h2 className="font-serif text-lg font-bold">
                Pilih dari Artikel Terbit
              </h2>
            </div>
            <div className="max-h-[640px] divide-y divide-[#efefef] overflow-y-auto">
              {articles.map((a) => {
                const isHero = featuredHeroIds.includes(a.id);
                const isPick = editorsPickIds.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.1em] text-[#737373]">
                        {a.category.name}
                      </p>
                      <p className="truncate font-serif text-sm font-bold text-[#111111]">
                        {a.title}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleHero(a.id)}
                        disabled={!isHero && featuredHeroIds.length >= 4}
                        className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-semibold disabled:opacity-35 ${
                          isHero
                            ? "border-amber-500 bg-amber-100 text-amber-900"
                            : "border-[#e5e5e5] text-[#525252] hover:border-[#111111]"
                        }`}
                      >
                        <Star className="h-3 w-3" />{" "}
                        {isHero ? "Hero ✓" : "+ Hero"}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePick(a.id)}
                        disabled={!isPick && editorsPickIds.length >= 4}
                        className={`border px-2.5 py-1 text-[11px] font-semibold disabled:opacity-35 ${
                          isPick
                            ? "border-[#111111] bg-[#111111] text-white"
                            : "border-[#e5e5e5] text-[#525252] hover:border-[#111111]"
                        }`}
                      >
                        {isPick ? "Pilihan ✓" : "+ Pilihan"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
