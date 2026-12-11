"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { PenSquare, Search, Trash2, ExternalLink, Loader2, Eye } from "lucide-react";

interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED";
  isFeaturedHero: boolean;
  isEditorsPick: boolean;
  publishedAt?: string | null;
  updatedAt: string;
  readingTimeMin: number;
  viewCount: number;
  category: { id: string; name: string };
  author: { id: string; name: string };
  coverMedia?: { thumbUrl?: string | null; url: string } | null;
}

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const fetchArticles = async (search = q, status = statusFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (status) params.set("status", status);
      const res = await fetch(`/api/admin/articles?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setArticles(data.articles || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Hapus artikel "${title}" secara permanen?`)) return;
    const res = await fetch(`/api/admin/articles/${id}`, { method: "DELETE" });
    if (res.ok) {
      setArticles((prev) => prev.filter((a) => a.id !== id));
    }
  };

  return (
    <AdminShell
      title="Artikel Berita"
      subtitle="Tulis berita baru dengan editor Medium WYSIWYG atau kelola arsip berita terbit."
      actions={
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:opacity-90"
        >
          <PenSquare className="h-3.5 w-3.5" /> Tulis Berita Baru
        </Link>
      }
    >
      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3 border border-[#e5e5e5] bg-white p-4">
        <div className="flex flex-1 items-center gap-2 border border-[#e5e5e5] px-3 py-2">
          <Search className="h-4 w-4 text-[#737373]" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              fetchArticles(e.target.value, statusFilter);
            }}
            placeholder="Cari judul atau slug artikel..."
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            fetchArticles(q, e.target.value);
          }}
          className="border border-[#e5e5e5] bg-white px-3 py-2 text-sm outline-none"
        >
          <option value="">Semua Status</option>
          <option value="PUBLISHED">Terbit</option>
          <option value="DRAFT">Draf</option>
          <option value="SCHEDULED">Terjadwal</option>
        </select>
      </div>

      {/* Table */}
      <div className="border border-[#e5e5e5] bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-xs text-[#737373]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memuat artikel...
          </div>
        ) : articles.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#737373]">
            Belum ada artikel yang cocok.
          </p>
        ) : (
          <div className="divide-y divide-[#efefef]">
            {articles.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-[#fafafa]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="h-14 w-20 shrink-0 overflow-hidden bg-[#f2f2f2]">
                    {a.coverMedia && (
                      <img
                        src={a.coverMedia.thumbUrl || a.coverMedia.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/admin/articles/${a.id}/edit`}
                      className="font-serif text-lg font-bold text-[#111111] hover:underline line-clamp-1"
                    >
                      {a.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#737373]">
                      <span className="font-medium text-[#111111]">
                        {a.category.name}
                      </span>
                      <span>·</span>
                      <span>{a.author.name}</span>
                      <span>·</span>
                      <span>{a.readingTimeMin} mnt</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3" /> {a.viewCount} dibaca
                      </span>
                      {a.isFeaturedHero && (
                        <span className="bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          HERO
                        </span>
                      )}
                      {a.isEditorsPick && (
                        <span className="bg-neutral-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          PILIHAN
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                      a.status === "PUBLISHED"
                        ? "bg-emerald-50 text-emerald-800"
                        : a.status === "SCHEDULED"
                          ? "bg-blue-50 text-blue-800"
                          : "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    {a.status}
                  </span>

                  {a.status === "PUBLISHED" && (
                    <a
                      href={`${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949").replace(/\/+$/, "")}/berita/${a.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-[#e5e5e5] p-1.5 text-[#525252] hover:border-[#111111] hover:text-[#111111]"
                      title="Lihat publik"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <Link
                    href={`/admin/articles/${a.id}/edit`}
                    className="border border-[#e5e5e5] px-3 py-1.5 text-xs font-semibold hover:border-[#111111]"
                  >
                    Edit
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleDelete(a.id, a.title)}
                    className="border border-[#e5e5e5] p-1.5 text-red-600 hover:border-red-600 hover:bg-red-50"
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
    </AdminShell>
  );
}
