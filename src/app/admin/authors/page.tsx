"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Plus, Trash2 } from "lucide-react";

interface AuthorItem {
  id: string;
  name: string;
  slug: string;
  roleTitle?: string | null;
  bio?: string | null;
  _count?: { articles: number };
}

export default function AdminAuthorsPage() {
  const [authors, setAuthors] = useState<AuthorItem[]>([]);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [bio, setBio] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/authors");
    if (res.ok) {
      const data = await res.json();
      setAuthors(data.authors || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/authors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, roleTitle, bio }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menambah penulis");
      return;
    }
    setName("");
    setRoleTitle("");
    setBio("");
    load();
  };

  const handleDelete = async (a: AuthorItem) => {
    if (!confirm(`Hapus profil penulis "${a.name}"?`)) return;
    const res = await fetch(`/api/admin/authors/${a.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus penulis");
      return;
    }
    load();
  };

  return (
    <AdminShell
      title="Penulis & Redaksi"
      subtitle="Kelola nama jurnalis, redaktur, dan biro daerah untuk byline artikel."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="h-fit space-y-4 border border-[#e5e5e5] bg-white p-6 lg:col-span-4"
        >
          <h2 className="font-serif text-lg font-bold">Tambah Penulis</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold">Nama Lengkap</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Ir. Mukroni"
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Jabatan / Biro</label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="mis. Redaktur / Biro Jakarta"
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Bio Singkat</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 bg-[#111111] py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Simpan Penulis
          </button>
        </form>

        <div className="border border-[#e5e5e5] bg-white lg:col-span-8">
          <div className="border-b border-[#e5e5e5] px-5 py-3.5">
            <h2 className="font-serif text-lg font-bold">
              Daftar Penulis ({authors.length})
            </h2>
          </div>
          <div className="divide-y divide-[#efefef]">
            {authors.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="font-serif text-base font-bold text-[#111111]">
                    {a.name}
                  </p>
                  <p className="text-xs text-[#737373]">
                    {a.roleTitle || "Redaksi"} · /penulis/{a.slug} ·{" "}
                    {a._count?.articles ?? 0} artikel
                  </p>
                  {a.bio && (
                    <p className="mt-1 text-xs text-[#525252]">{a.bio}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(a)}
                  className="border border-[#e5e5e5] p-1.5 text-red-600 hover:bg-red-50"
                  title="Hapus"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
