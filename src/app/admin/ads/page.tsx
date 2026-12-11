"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";
import {
  Plus,
  Trash2,
  Image as ImageIcon,
  Code2,
  ExternalLink,
  MousePointerClick,
  Eye,
  Pencil,
  X,
  Check,
  Loader2,
} from "lucide-react";

type AdPosition =
  | "HEADER_LEADERBOARD"
  | "HOME_SIDEBAR"
  | "HOME_MID_BANNER"
  | "ARTICLE_TOP"
  | "ARTICLE_BOTTOM"
  | "CATEGORY_TOP";

type AdFormat = "IMAGE_BANNER" | "HTML_CODE";

interface AdItem {
  id: string;
  name: string;
  position: AdPosition;
  format: AdFormat;
  imageUrl?: string | null;
  targetUrl?: string | null;
  altText?: string | null;
  htmlCode?: string | null;
  isActive: boolean;
  sortOrder: number;
  startsAt?: string | null;
  endsAt?: string | null;
  impressions: number;
  clicks: number;
}

const POSITION_META: Record<
  AdPosition,
  { label: string; sizeHint: string; description: string }
> = {
  HEADER_LEADERBOARD: {
    label: "Header Billboard",
    sizeHint: "970×200 px",
    description: "Banner billboard di bawah navigasi rubrik utama.",
  },
  HOME_SIDEBAR: {
    label: "Beranda — Sidebar Kanan",
    sizeHint: "300×250 / 300×600 px",
    description: "Tampil di bawah Pilihan Redaksi pada halaman utama.",
  },
  HOME_MID_BANNER: {
    label: "Beranda — Tengah (Antar Grid)",
    sizeHint: "970×400 px",
    description: "Banner billboard penuh antara grid 4 kolom dan 3 kolom beranda.",
  },
  ARTICLE_TOP: {
    label: "Artikel — Atas Isi Berita",
    sizeHint: "728×90 px",
    description: "Banner sponsor di atas paragraf pembuka artikel.",
  },
  ARTICLE_BOTTOM: {
    label: "Artikel — Bawah Isi Berita",
    sizeHint: "728×90 / 728×180 px",
    description: "Banner di bawah isi artikel sebelum Berita Terkait.",
  },
  CATEGORY_TOP: {
    label: "Halaman Rubrik & Indeks",
    sizeHint: "970×200 px",
    description: "Banner billboard di atas daftar berita rubrik & indeks.",
  },
};

const EMPTY_FORM = {
  id: "",
  name: "",
  position: "HEADER_LEADERBOARD" as AdPosition,
  format: "IMAGE_BANNER" as AdFormat,
  imageUrl: "",
  targetUrl: "",
  altText: "",
  htmlCode: "",
  isActive: true,
  sortOrder: 0,
  startsAt: "",
  endsAt: "",
};

export default function AdminAdsPage() {
  const [ads, setAds] = useState<AdItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");
  const [mediaOpen, setMediaOpen] = useState(false);
  const [filterPos, setFilterPos] = useState<string>("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ads");
      if (res.ok) {
        const data = await res.json();
        setAds(data.ads || []);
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

    const payload = {
      name: form.name,
      position: form.position,
      format: form.format,
      imageUrl: form.format === "IMAGE_BANNER" ? form.imageUrl || null : null,
      targetUrl: form.format === "IMAGE_BANNER" ? form.targetUrl || null : null,
      altText: form.format === "IMAGE_BANNER" ? form.altText || null : null,
      htmlCode: form.format === "HTML_CODE" ? form.htmlCode || null : null,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
    };

    try {
      const res = await fetch(
        form.id ? `/api/admin/ads/${form.id}` : "/api/admin/ads",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan iklan");
        return;
      }
      setSavedMsg(form.id ? "Iklan diperbarui!" : "Iklan berhasil ditambahkan!");
      setForm(EMPTY_FORM);
      load();
      setTimeout(() => setSavedMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (ad: AdItem) => {
    setError("");
    setForm({
      id: ad.id,
      name: ad.name,
      position: ad.position,
      format: ad.format,
      imageUrl: ad.imageUrl || "",
      targetUrl: ad.targetUrl || "",
      altText: ad.altText || "",
      htmlCode: ad.htmlCode || "",
      isActive: ad.isActive,
      sortOrder: ad.sortOrder,
      startsAt: ad.startsAt ? ad.startsAt.slice(0, 16) : "",
      endsAt: ad.endsAt ? ad.endsAt.slice(0, 16) : "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggle = async (ad: AdItem) => {
    await fetch(`/api/admin/ads/${ad.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !ad.isActive }),
    });
    load();
  };

  const handleDelete = async (ad: AdItem) => {
    if (!confirm(`Hapus iklan "${ad.name}"?`)) return;
    await fetch(`/api/admin/ads/${ad.id}`, { method: "DELETE" });
    if (form.id === ad.id) setForm(EMPTY_FORM);
    load();
  };

  const visibleAds = filterPos
    ? ads.filter((a) => a.position === filterPos)
    : ads;

  const activePosInfo = POSITION_META[form.position];

  return (
    <AdminShell
      title="Manajer Iklan & Sponsor"
      subtitle="Kelola banner Iklan Warteg, sponsor langsung, atau kode Google AdSense di 6 slot editorial tanpa merusak tampilan Gazeta."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 border border-[#e5e5e5] bg-white p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold">
              {form.id ? "Edit Kampanye Iklan" : "Tambah Iklan Baru"}
            </h2>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="inline-flex items-center gap-1 text-xs text-[#737373] hover:text-[#111111]"
              >
                <X className="h-3.5 w-3.5" /> Batal Edit
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Nama Kampanye / Sponsor
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="mis. Promo Koperasi Warteg Nusantara"
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Posisi Slot Iklan
            </label>
            <select
              value={form.position}
              onChange={(e) =>
                setForm({ ...form, position: e.target.value as AdPosition })
              }
              className="w-full border border-[#e5e5e5] bg-white px-3 py-2 text-sm outline-none focus:border-[#111111]"
            >
              {Object.entries(POSITION_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label} ({meta.sizeHint})
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#737373]">
              {activePosInfo.description} Rekomendasi: <strong>{activePosInfo.sizeHint}</strong>.
            </p>
          </div>

          {/* Format Toggle */}
          <div>
            <label className="mb-1 block text-xs font-semibold">Format Iklan</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, format: "IMAGE_BANNER" })}
                className={`flex items-center justify-center gap-1.5 border py-2 text-xs font-semibold ${
                  form.format === "IMAGE_BANNER"
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#e5e5e5] text-[#525252]"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" /> Banner Gambar
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, format: "HTML_CODE" })}
                className={`flex items-center justify-center gap-1.5 border py-2 text-xs font-semibold ${
                  form.format === "HTML_CODE"
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#e5e5e5] text-[#525252]"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" /> HTML / AdSense
              </button>
            </div>
          </div>

          {form.format === "IMAGE_BANNER" ? (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Gambar Banner
                </label>
                {form.imageUrl && (
                  <div className="mb-2 border border-[#e5e5e5] bg-[#fafafa] p-2">
                    <img
                      src={form.imageUrl}
                      alt="Pratinjau banner"
                      className="mx-auto max-h-36 object-contain"
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) =>
                      setForm({ ...form, imageUrl: e.target.value })
                    }
                    placeholder="/uploads/... atau URL gambar"
                    className="flex-1 border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={() => setMediaOpen(true)}
                    className="border border-[#111111] px-3 py-2 text-xs font-semibold hover:bg-[#111111] hover:text-white"
                  >
                    Pilih / Unggah
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Tautan Tujuan (Klik Banner)
                </label>
                <input
                  type="url"
                  value={form.targetUrl}
                  onChange={(e) =>
                    setForm({ ...form, targetUrl: e.target.value })
                  }
                  placeholder="https://sponsor-anda.com"
                  className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Alt Text Gambar (SEO)
                </label>
                <input
                  type="text"
                  value={form.altText}
                  onChange={(e) => setForm({ ...form, altText: e.target.value })}
                  placeholder="Deskripsi singkat banner sponsor"
                  className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Kode HTML / Google AdSense
              </label>
              <textarea
                rows={5}
                value={form.htmlCode}
                onChange={(e) => setForm({ ...form, htmlCode: e.target.value })}
                placeholder='<ins class="adsbygoogle" ...></ins>'
                className="w-full border border-[#e5e5e5] p-3 font-mono text-xs outline-none focus:border-[#111111]"
              />
            </div>
          )}

          {/* Schedule & Order */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#525252]">
                Mulai Tayang (Opsional)
              </label>
              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                className="w-full border border-[#e5e5e5] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#525252]">
                Berakhir (Opsional)
              </label>
              <input
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                className="w-full border border-[#e5e5e5] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Aktifkan iklan sekarang
            </label>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#737373]">Urutan:</span>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
                }
                className="w-16 border border-[#e5e5e5] px-2 py-1 text-xs"
              />
            </div>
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
            {form.id ? "Perbarui Iklan" : "Simpan Iklan"}
          </button>
        </form>

        {/* Active Ads List Column */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#e5e5e5] bg-white px-5 py-3.5">
            <h2 className="font-serif text-lg font-bold">
              Daftar Slot Iklan ({visibleAds.length})
            </h2>
            <select
              value={filterPos}
              onChange={(e) => setFilterPos(e.target.value)}
              className="border border-[#e5e5e5] bg-white px-3 py-1.5 text-xs outline-none"
            >
              <option value="">Semua Posisi</option>
              {Object.entries(POSITION_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div className="border border-[#e5e5e5] bg-white">
            {loading ? (
              <div className="py-16 text-center text-xs text-[#737373]">
                Memuat iklan...
              </div>
            ) : visibleAds.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="font-serif text-lg font-bold text-[#111111]">
                  Belum ada iklan di slot ini
                </p>
                <p className="mt-1 text-xs text-[#737373]">
                  Slot iklan otomatis disembunyikan di halaman publik sampai Anda
                  menambahkan iklan aktif di formulir sebelah kiri.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#efefef]">
                {visibleAds.map((ad) => (
                  <div
                    key={ad.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden border border-[#e5e5e5] bg-[#fafafa]">
                        {ad.format === "IMAGE_BANNER" && ad.imageUrl ? (
                          <img
                            src={ad.imageUrl}
                            alt={ad.altText || ad.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Code2 className="h-5 w-5 text-[#737373]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-serif text-base font-bold text-[#111111]">
                          {ad.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#737373]">
                          {POSITION_META[ad.position]?.label} ·{" "}
                          {ad.format === "HTML_CODE" ? "HTML/AdSense" : "Banner"}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#525252]">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Eye className="h-3 w-3" /> {ad.impressions} tayangan
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium">
                            <MousePointerClick className="h-3 w-3" /> {ad.clicks} klik
                          </span>
                          <span className="font-semibold text-[#111111]">
                            CTR{" "}
                            {ad.impressions > 0
                              ? `${((ad.clicks / ad.impressions) * 100).toFixed(2)}%`
                              : "0.00%"}
                          </span>
                          {ad.targetUrl && (
                            <a
                              href={ad.targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 truncate max-w-[200px] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> {ad.targetUrl}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(ad)}
                        className={`border px-2.5 py-1 text-xs font-semibold ${
                          ad.isActive
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "border-[#e5e5e5] text-[#737373]"
                        }`}
                      >
                        {ad.isActive ? "Aktif" : "Nonaktif"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(ad)}
                        className="border border-[#e5e5e5] p-1.5 text-[#525252] hover:border-[#111111] hover:text-[#111111]"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ad)}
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
      </div>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(media) => {
          setForm((prev) => ({
            ...prev,
            imageUrl: media.url,
            altText: prev.altText || media.alt || media.originalName,
          }));
        }}
      />
    </AdminShell>
  );
}
