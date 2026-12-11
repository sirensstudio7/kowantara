"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Plus, Trash2, Check } from "lucide-react";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  isPrimaryNav: boolean;
  navOrder: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  _count?: { articles: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrimaryNav, setIsPrimaryNav] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/categories");
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, isPrimaryNav }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal membuat rubrik");
      return;
    }
    setName("");
    setDescription("");
    setIsPrimaryNav(false);
    load();
  };

  const togglePrimary = async (cat: CategoryItem) => {
    await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPrimaryNav: !cat.isPrimaryNav }),
    });
    load();
  };

  const updateOrder = async (cat: CategoryItem, navOrder: number) => {
    await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ navOrder }),
    });
    load();
  };

  const handleDelete = async (cat: CategoryItem) => {
    if (!confirm(`Hapus rubrik "${cat.name}"?`)) return;
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus rubrik");
      return;
    }
    load();
  };

  return (
    <AdminShell
      title="Rubrik & Navigasi Utama"
      subtitle="Tandai maksimal 6–7 rubrik sebagai Navigasi Utama (baris atas Gazeta); sisanya otomatis masuk menu dropdown Rubrik."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="h-fit space-y-4 border border-[#e5e5e5] bg-white p-6 lg:col-span-4"
        >
          <h2 className="font-serif text-lg font-bold">Tambah Rubrik Baru</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold">Nama Rubrik</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Ekonomi & UKM"
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Deskripsi SEO Rubrik
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan rubrik untuk halaman arsip & meta description..."
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isPrimaryNav}
              onChange={(e) => setIsPrimaryNav(e.target.checked)}
            />
            Tampilkan di Navigasi Utama (Top Bar)
          </label>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 bg-[#111111] py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Simpan Rubrik
          </button>
        </form>

        <div className="border border-[#e5e5e5] bg-white lg:col-span-8">
          <div className="border-b border-[#e5e5e5] px-5 py-3.5">
            <h2 className="font-serif text-lg font-bold">
              Daftar Rubrik ({categories.length})
            </h2>
          </div>
          <div className="divide-y divide-[#efefef]">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div>
                  <p className="font-serif text-base font-bold text-[#111111]">
                    {cat.name}
                  </p>
                  <p className="text-xs text-[#737373]">
                    /rubrik/{cat.slug} · {cat._count?.articles ?? 0} artikel
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    defaultValue={cat.navOrder}
                    onBlur={(e) =>
                      updateOrder(cat, Number(e.target.value) || 100)
                    }
                    className="w-16 border border-[#e5e5e5] px-2 py-1 text-xs"
                    title="Urutan navigasi"
                  />
                  <button
                    type="button"
                    onClick={() => togglePrimary(cat)}
                    className={`inline-flex items-center gap-1 border px-2.5 py-1 text-xs font-semibold ${
                      cat.isPrimaryNav
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#e5e5e5] text-[#525252]"
                    }`}
                  >
                    {cat.isPrimaryNav && <Check className="h-3 w-3" />}
                    {cat.isPrimaryNav ? "Nav Utama" : "Dropdown"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="border border-[#e5e5e5] p-1.5 text-red-600 hover:bg-red-50"
                    title="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
