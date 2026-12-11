"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { MediaItem } from "@/components/admin/MediaPickerModal";
import { Upload, Trash2, Copy, Check, Loader2 } from "lucide-react";

export default function AdminMediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media");
      if (res.ok) {
        const data = await res.json();
        setItems(data.media || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      if (res.ok) load();
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus gambar ini dari server & pustaka?")) return;
    await fetch(`/api/admin/media/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((m) => m.id !== id));
  };

  const handleCopy = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <AdminShell
      title="Pustaka Media"
      subtitle="Semua foto berita otomatis dioptimalkan ke WebP (1600w, 800w, 300w) melalui Sharp."
      actions={
        <label className="inline-flex cursor-pointer items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:opacity-90">
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          {uploading ? "Memproses..." : "Unggah Gambar"}
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      }
    >
      {loading ? (
        <div className="py-16 text-center text-xs text-[#737373]">Memuat...</div>
      ) : items.length === 0 ? (
        <div className="border border-[#e5e5e5] bg-white py-16 text-center text-sm text-[#737373]">
          Belum ada gambar di pustaka media.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m) => (
            <div
              key={m.id}
              className="flex flex-col overflow-hidden border border-[#e5e5e5] bg-white"
            >
              <div className="aspect-[16/10] bg-[#f4f4f4]">
                <img
                  src={m.cardUrl || m.url}
                  alt={m.alt || m.originalName}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <p className="truncate text-xs font-semibold text-[#111111]">
                    {m.alt || m.originalName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#737373]">
                    {m.width && m.height ? `${m.width}×${m.height}` : "WebP"} ·{" "}
                    {m.sizeBytes ? `${Math.round(m.sizeBytes / 1024)} KB` : ""}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#efefef] pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(m.id, m.url)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#525252] hover:text-[#111111]"
                  >
                    {copiedId === m.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Salin URL
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    className="text-red-600 hover:opacity-75"
                    title="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
