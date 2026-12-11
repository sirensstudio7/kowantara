"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { extractYouTubeId, getYouTubeThumbnailUrl } from "@/lib/youtube";
import {
  Plus,
  Trash2,
  Pencil,
  Star,
  ExternalLink,
  X,
  Check,
  Loader2,
  Play,
} from "lucide-react";

interface VideoItem {
  id: string;
  title: string;
  slug: string;
  youtubeUrl: string;
  youtubeId: string;
  description?: string | null;
  categoryLabel: string;
  duration?: string | null;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  publishedAt: string;
}

const EMPTY_FORM = {
  id: "",
  title: "",
  youtubeUrl: "",
  categoryLabel: "Kowantara TV",
  duration: "",
  description: "",
  isFeatured: false,
  isPublished: true,
  sortOrder: 0,
};

export default function AdminVideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  const previewYoutubeId = useMemo(
    () => extractYouTubeId(form.youtubeUrl),
    [form.youtubeUrl]
  );

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/videos");
      if (res.ok) {
        const data = await res.json();
        setVideos(data.videos || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSavedMsg("");

    try {
      const res = await fetch(
        form.id ? `/api/admin/videos/${form.id}` : "/api/admin/videos",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: form.title,
            youtubeUrl: form.youtubeUrl,
            categoryLabel: form.categoryLabel || "Kowantara TV",
            duration: form.duration || null,
            description: form.description || null,
            isFeatured: form.isFeatured,
            isPublished: form.isPublished,
            sortOrder: Number(form.sortOrder) || 0,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan video");
        return;
      }
      setSavedMsg(form.id ? "Video diperbarui!" : "Video berhasil ditambahkan!");
      setForm(EMPTY_FORM);
      load();
      setTimeout(() => setSavedMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (v: VideoItem) => {
    setError("");
    setForm({
      id: v.id,
      title: v.title,
      youtubeUrl: v.youtubeUrl,
      categoryLabel: v.categoryLabel,
      duration: v.duration || "",
      description: v.description || "",
      isFeatured: v.isFeatured,
      isPublished: v.isPublished,
      sortOrder: v.sortOrder,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const togglePublish = async (v: VideoItem) => {
    await fetch(`/api/admin/videos/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !v.isPublished }),
    });
    load();
  };

  const setFeatured = async (v: VideoItem) => {
    await fetch(`/api/admin/videos/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFeatured: !v.isFeatured }),
    });
    load();
  };

  const handleDelete = async (v: VideoItem) => {
    if (!confirm(`Hapus video "${v.title}"?`)) return;
    await fetch(`/api/admin/videos/${v.id}`, { method: "DELETE" });
    if (form.id === v.id) setForm(EMPTY_FORM);
    load();
  };

  return (
    <AdminShell
      title="Video YouTube (Kowantara TV)"
      subtitle="Tempel tautan YouTube untuk menampilkannya di section Video Pilihan pada beranda dan halaman /video."
      actions={
        <a
          href={`${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949").replace(/\/+$/, "")}/video`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 border border-[#e5e5e5] bg-white px-3.5 py-2 text-xs font-semibold hover:border-[#111111]"
        >
          Lihat Halaman Video <ExternalLink className="h-3.5 w-3.5" />
        </a>
      }
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 border border-[#e5e5e5] bg-white p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold">
              {form.id ? "Edit Video YouTube" : "Tambah Video YouTube"}
            </h2>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="inline-flex items-center gap-1 text-xs text-[#737373] hover:text-[#111111]"
              >
                <X className="h-3.5 w-3.5" /> Batal
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Link YouTube
            </label>
            <input
              type="text"
              required
              value={form.youtubeUrl}
              onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
            {form.youtubeUrl.trim() && !previewYoutubeId && (
              <p className="mt-1 text-[11px] text-red-600">
                Format tautan YouTube belum dikenali.
              </p>
            )}
          </div>

          {/* Instant Live YouTube Thumbnail Preview */}
          {previewYoutubeId && (
            <div className="overflow-hidden border border-[#e5e5e5] bg-[#0a0a0a]">
              <div className="relative aspect-video w-full">
                <img
                  src={getYouTubeThumbnailUrl(previewYoutubeId, "hq")}
                  alt="Pratinjau YouTube"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#111111]">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </span>
                </div>
                <span className="absolute bottom-2 left-2 bg-black/80 px-2 py-0.5 font-mono text-[10px] text-white">
                  ID: {previewYoutubeId}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Judul Video
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="mis. Liputan Khusus: Aspirasi Pengusaha Warteg Nusantara"
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Label Rubrik Video
              </label>
              <input
                type="text"
                value={form.categoryLabel}
                onChange={(e) =>
                  setForm({ ...form, categoryLabel: e.target.value })
                }
                placeholder="Kowantara TV"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Durasi (Opsional)
              </label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="04:25"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Ringkasan singkat isi video yang tampil di bawah pemutar utama..."
              className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) =>
                  setForm({ ...form, isFeatured: e.target.checked })
                }
              />
              Jadikan Video Utama (Featured)
            </label>

            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm({ ...form, isPublished: e.target.checked })
                }
              />
              Terbitkan sekarang
            </label>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}
          {savedMsg && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="h-3.5 w-3.5" /> {savedMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-1.5 bg-[#111111] py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            {form.id ? "Perbarui Video" : "Simpan Video"}
          </button>
        </form>

        {/* Videos List Column */}
        <div className="border border-[#e5e5e5] bg-white lg:col-span-7">
          <div className="border-b border-[#e5e5e5] px-5 py-3.5">
            <h2 className="font-serif text-lg font-bold">
              Daftar Video ({videos.length})
            </h2>
          </div>

          {loading ? (
            <div className="py-16 text-center text-xs text-[#737373]">
              Memuat video...
            </div>
          ) : videos.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="font-serif text-lg font-bold text-[#111111]">
                Belum ada video YouTube
              </p>
              <p className="mt-1 text-xs text-[#737373]">
                Tempel link YouTube pertama Anda pada formulir di sebelah kiri.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#efefef]">
              {videos.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div className="relative aspect-video w-28 shrink-0 overflow-hidden bg-[#111111]">
                      <img
                        src={getYouTubeThumbnailUrl(v.youtubeId, "hq")}
                        alt={v.title}
                        className="h-full w-full object-cover"
                      />
                      {v.duration && (
                        <span className="absolute bottom-1 right-1 bg-black/80 px-1 py-0.5 text-[9px] font-semibold text-white">
                          {v.duration}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-serif text-base font-bold text-[#111111]">
                        {v.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#737373]">
                        {v.categoryLabel} · ID: {v.youtubeId}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFeatured(v)}
                      className={`inline-flex items-center gap-1 border px-2 py-1 text-[11px] font-semibold ${
                        v.isFeatured
                          ? "border-amber-500 bg-amber-100 text-amber-900"
                          : "border-[#e5e5e5] text-[#525252] hover:border-[#111111]"
                      }`}
                      title="Jadikan video utama"
                    >
                      <Star className="h-3 w-3" /> Utama
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePublish(v)}
                      className={`border px-2.5 py-1 text-xs font-semibold ${
                        v.isPublished
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-[#e5e5e5] text-[#737373]"
                      }`}
                    >
                      {v.isPublished ? "Terbit" : "Draf"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(v)}
                      className="border border-[#e5e5e5] p-1.5 text-[#525252] hover:border-[#111111]"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(v)}
                      className="border border-[#e5e5e5] p-1.5 text-red-600 hover:bg-red-50"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
