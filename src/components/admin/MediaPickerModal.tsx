"use client";

import React, { useEffect, useState } from "react";
import { Upload, X, Search, Check, Loader2 } from "lucide-react";

export interface MediaItem {
  id: string;
  url: string;
  cardUrl?: string | null;
  thumbUrl?: string | null;
  originalName: string;
  alt?: string | null;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
  sizeBytes?: number;
}

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (media: MediaItem) => void;
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
}: MediaPickerModalProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [uploadAlt, setUploadAlt] = useState("");

  const loadMedia = async (search = "") => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/media${search ? `?q=${encodeURIComponent(search)}` : ""}`
      );
      if (res.ok) {
        const data = await res.json();
        setItems(data.media || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadMedia();
    }
  }, [open]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (uploadAlt.trim()) fd.append("alt", uploadAlt.trim());
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengunggah gambar");
      } else {
        setItems((prev) => [data.media, ...prev]);
        setUploadAlt("");
        onSelect(data.media);
        onClose();
      }
    } catch {
      setError("Gagal mengunggah gambar");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col border border-[#e5e5e5] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e5e5e5] px-6 py-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#111111]">
              Pustaka Media & Unggah Gambar
            </h2>
            <p className="text-xs text-[#737373]">
              Gambar otomatis dikonversi & dioptimalkan ke WebP (1600w, 800w, 300w).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#737373] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Upload + Search Bar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[#e5e5e5] bg-[#fafafa] px-6 py-3.5">
          <input
            type="text"
            value={uploadAlt}
            onChange={(e) => setUploadAlt(e.target.value)}
            placeholder="Alt text untuk gambar baru (opsional, bagus untuk SEO)"
            className="min-w-[220px] flex-1 border border-[#e5e5e5] bg-white px-3 py-2 text-xs outline-none focus:border-[#111111]"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-white hover:opacity-90">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? "Memproses WebP..." : "Unggah Gambar"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex items-center gap-2 border-b border-[#e5e5e5] px-6 py-2.5">
          <Search className="h-4 w-4 text-[#737373]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              loadMedia(e.target.value);
            }}
            placeholder="Cari berdasarkan nama file atau alt text..."
            className="flex-1 bg-transparent text-xs outline-none"
          />
        </div>

        {error && (
          <div className="bg-red-50 px-6 py-2 text-xs text-red-700">{error}</div>
        )}

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-xs text-[#737373]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memuat media...
            </div>
          ) : items.length === 0 ? (
            <p className="py-16 text-center text-sm text-[#737373]">
              Belum ada gambar. Unggah gambar pertama Anda di atas.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group relative flex flex-col overflow-hidden border border-[#e5e5e5] bg-white text-left transition-all hover:border-[#111111]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#f5f5f5]">
                    <img
                      src={item.cardUrl || item.url}
                      alt={item.alt || item.originalName}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11px] font-medium text-[#111111]">
                      {item.alt || item.originalName}
                    </p>
                    <p className="text-[10px] text-[#737373]">
                      {item.width && item.height
                        ? `${item.width}×${item.height}px`
                        : "WebP"}
                    </p>
                  </div>
                  <div className="absolute right-2 top-2 hidden h-6 w-6 items-center justify-center rounded-full bg-[#111111] text-white group-hover:flex">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
