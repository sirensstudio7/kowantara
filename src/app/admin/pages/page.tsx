"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { MediumEditor } from "@/components/editor/MediumEditor";
import { Plus, Save, Trash2, ExternalLink, Check, Loader2 } from "lucide-react";

interface PageItem {
  id: string;
  title: string;
  slug: string;
  contentJson: unknown;
  contentHtml: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  isPublished: boolean;
  showInFooter: boolean;
  footerOrder: number;
}

export default function AdminPagesPage() {
  const [pages, setPages] = useState<PageItem[]>([]);
  const [active, setActive] = useState<PageItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    const res = await fetch("/api/admin/pages");
    if (res.ok) {
      const data = await res.json();
      setPages(data.pages || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleNew = () => {
    setActive({
      id: "",
      title: "",
      slug: "",
      contentJson: { type: "doc", content: [{ type: "paragraph" }] },
      contentHtml: "",
      metaTitle: "",
      metaDescription: "",
      isPublished: true,
      showInFooter: true,
      footerOrder: pages.length + 1,
    });
  };

  const handleSave = async () => {
    if (!active || !active.title.trim()) return;
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch(
        active.id ? `/api/admin/pages/${active.id}` : "/api/admin/pages",
        {
          method: active.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(active),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setActive(data.page);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus halaman statis ini?")) return;
    await fetch(`/api/admin/pages/${id}`, { method: "DELETE" });
    if (active?.id === id) setActive(null);
    load();
  };

  return (
    <AdminShell
      title="Halaman Pers & Statis"
      subtitle="Edit halaman Tentang Kami, Redaksi, Pedoman Media Siber, Kontak, dan Iklan menggunakan editor WYSIWYG."
      actions={
        <button
          type="button"
          onClick={handleNew}
          className="inline-flex items-center gap-1.5 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Halaman Baru
        </button>
      }
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar list */}
        <div className="border border-[#e5e5e5] bg-white lg:col-span-4">
          <div className="border-b border-[#e5e5e5] px-4 py-3">
            <h2 className="font-serif text-base font-bold">
              Daftar Halaman ({pages.length})
            </h2>
          </div>
          <div className="divide-y divide-[#efefef]">
            {pages.map((p) => (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 px-4 py-3 ${
                  active?.id === p.id ? "bg-[#f5f5f5]" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActive(p)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-serif text-sm font-bold text-[#111111]">
                    {p.title}
                  </p>
                  <p className="text-[11px] text-[#737373]">/{p.slug}</p>
                </button>
                <a
                  href={`${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949").replace(/\/+$/, "")}/${p.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-[#737373] hover:text-[#111111]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="p-1 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Editor pane */}
        <div className="border border-[#e5e5e5] bg-white p-6 lg:col-span-8">
          {!active ? (
            <p className="py-20 text-center text-sm text-[#737373]">
              Pilih halaman di sebelah kiri untuk mengedit, atau klik &ldquo;Halaman
              Baru&rdquo;.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e5e5] pb-4">
                <input
                  type="text"
                  value={active.title}
                  onChange={(e) =>
                    setActive({ ...active, title: e.target.value })
                  }
                  placeholder="Judul Halaman..."
                  className="flex-1 font-serif text-2xl font-bold outline-none"
                />
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : saved ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {saved ? "Tersimpan" : "Simpan"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Slug URL</label>
                  <input
                    type="text"
                    value={active.slug}
                    onChange={(e) =>
                      setActive({ ...active, slug: e.target.value })
                    }
                    placeholder="tentang"
                    className="w-full border border-[#e5e5e5] px-3 py-1.5 text-xs outline-none focus:border-[#111111]"
                  />
                </div>
                <div className="flex items-end gap-5 pb-1.5 text-xs">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={active.isPublished}
                      onChange={(e) =>
                        setActive({ ...active, isPublished: e.target.checked })
                      }
                    />
                    Terbitkan
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={active.showInFooter}
                      onChange={(e) =>
                        setActive({ ...active, showInFooter: e.target.checked })
                      }
                    />
                    Tampilkan di Footer
                  </label>
                </div>
              </div>

              <div key={active.id || "new-page"} className="pt-2">
                <MediumEditor
                  initialContent={active.contentJson}
                  initialHtml={active.contentHtml}
                  onChange={({ json, html }) =>
                    setActive((prev) =>
                      prev ? { ...prev, contentJson: json, contentHtml: html } : prev
                    )
                  }
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
