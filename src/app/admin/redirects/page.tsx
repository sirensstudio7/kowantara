"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Plus, Trash2 } from "lucide-react";

interface RedirectItem {
  id: string;
  fromPath: string;
  toPath: string;
  type: "PERMANENT_301" | "TEMPORARY_302";
  isActive: boolean;
  hits: number;
}

export default function AdminRedirectsPage() {
  const [redirects, setRedirects] = useState<RedirectItem[]>([]);
  const [fromPath, setFromPath] = useState("");
  const [toPath, setToPath] = useState("");
  const [type, setType] = useState<"PERMANENT_301" | "TEMPORARY_302">(
    "PERMANENT_301"
  );
  const [error, setError] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/redirects");
    if (res.ok) {
      const data = await res.json();
      setRedirects(data.redirects || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/redirects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromPath, toPath, type, isActive: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menambah redirect");
      return;
    }
    setFromPath("");
    setToPath("");
    load();
  };

  const toggleActive = async (r: RedirectItem) => {
    await fetch(`/api/admin/redirects/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !r.isActive }),
    });
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus aturan redirect ini?")) return;
    await fetch(`/api/admin/redirects/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <AdminShell
      title="Manajer Redirect 301 / 302"
      subtitle="Pertahankan peringkat Google dari URL lama kowantaranews.com dengan pengalihan otomatis."
    >
      <form
        onSubmit={handleCreate}
        className="mb-6 grid grid-cols-1 gap-3 border border-[#e5e5e5] bg-white p-5 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={fromPath}
          onChange={(e) => setFromPath(e.target.value)}
          placeholder="/url-lama-wordpress"
          className="border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111] sm:col-span-4"
        />
        <input
          type="text"
          required
          value={toPath}
          onChange={(e) => setToPath(e.target.value)}
          placeholder="/berita/url-baru"
          className="border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111] sm:col-span-4"
        />
        <select
          value={type}
          onChange={(e) =>
            setType(e.target.value as "PERMANENT_301" | "TEMPORARY_302")
          }
          className="border border-[#e5e5e5] bg-white px-3 py-2 text-sm sm:col-span-2"
        >
          <option value="PERMANENT_301">301 Permanen</option>
          <option value="TEMPORARY_302">302 Sementara</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white sm:col-span-2"
        >
          <Plus className="h-3.5 w-3.5" /> Tambah
        </button>
        {error && (
          <p className="text-xs text-red-600 sm:col-span-12">{error}</p>
        )}
      </form>

      <div className="border border-[#e5e5e5] bg-white">
        <div className="border-b border-[#e5e5e5] px-5 py-3.5">
          <h2 className="font-serif text-lg font-bold">
            Aturan Terdaftar ({redirects.length})
          </h2>
        </div>
        <div className="divide-y divide-[#efefef]">
          {redirects.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
            >
              <div className="min-w-0 flex-1 font-mono">
                <span className="font-semibold text-[#111111]">{r.fromPath}</span>
                <span className="mx-2 text-[#737373]">→</span>
                <span className="text-emerald-800">{r.toPath}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="bg-[#f4f4f4] px-2 py-0.5 font-semibold">
                  {r.type === "TEMPORARY_302" ? "302" : "301"}
                </span>
                <span className="text-[#737373]">{r.hits} hit</span>
                <button
                  type="button"
                  onClick={() => toggleActive(r)}
                  className={`border px-2.5 py-1 font-semibold ${
                    r.isActive
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : "border-[#e5e5e5] text-[#737373]"
                  }`}
                >
                  {r.isActive ? "Aktif" : "Nonaktif"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  className="text-red-600 hover:opacity-75"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
