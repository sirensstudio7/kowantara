"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Image as ImageIcon,
  SearchCheck,
  SlidersHorizontal,
  Send,
  Save,
  ExternalLink,
  X,
  Loader2,
  Trash2,
  Eye,
} from "lucide-react";
import { MediumEditor } from "./MediumEditor";
import { ArticleSeoDrawer, ArticleSeoFields } from "./ArticleSeoDrawer";
import { MediaPickerModal, MediaItem } from "@/components/admin/MediaPickerModal";
import { analyzeArticleSeo } from "@/lib/seo-analyzer";

export interface StudioOption {
  id: string;
  name: string;
}

export interface StudioArticleInitial {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  contentJson: unknown;
  contentHtml: string;
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED";
  scheduledAt?: string | null;
  isFeaturedHero: boolean;
  isEditorsPick: boolean;
  editorsPickOrder: number;
  categoryId: string;
  authorId: string;
  coverMedia?: MediaItem | null;
  coverCaption: string;
  tags: string[];
  seo: ArticleSeoFields;
}

interface ArticleStudioProps {
  initial: StudioArticleInitial;
  categories: StudioOption[];
  authors: StudioOption[];
  siteUrl: string;
}

export function ArticleStudio({
  initial,
  categories,
  authors,
  siteUrl,
}: ArticleStudioProps) {
  const router = useRouter();
  const [articleId, setArticleId] = useState<string | undefined>(initial.id);
  const [title, setTitle] = useState(initial.title);
  const [excerpt, setExcerpt] = useState(initial.excerpt);
  const [contentJson, setContentJson] = useState<unknown>(initial.contentJson);
  const [contentHtml, setContentHtml] = useState(initial.contentHtml);
  const [wordCount, setWordCount] = useState(0);

  const [status, setStatus] = useState<"DRAFT" | "SCHEDULED" | "PUBLISHED">(
    initial.status
  );
  const [scheduledAt, setScheduledAt] = useState(
    initial.scheduledAt ? initial.scheduledAt.slice(0, 16) : ""
  );
  const [categoryId, setCategoryId] = useState(
    initial.categoryId || categories[0]?.id || ""
  );
  const [authorId, setAuthorId] = useState(
    initial.authorId || authors[0]?.id || ""
  );
  const [coverMedia, setCoverMedia] = useState<MediaItem | null>(
    initial.coverMedia ?? null
  );
  const [coverCaption, setCoverCaption] = useState(initial.coverCaption);
  const [tagsInput, setTagsInput] = useState(initial.tags.join(", "));
  const [isFeaturedHero, setIsFeaturedHero] = useState(initial.isFeaturedHero);
  const [isEditorsPick, setIsEditorsPick] = useState(initial.isEditorsPick);
  const [editorsPickOrder, setEditorsPickOrder] = useState(
    initial.editorsPickOrder
  );

  const [seo, setSeo] = useState<ArticleSeoFields>(initial.seo);

  const [seoOpen, setSeoOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<
    "idle" | "saving" | "saved" | "dirty"
  >("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string>("");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const isFirstRender = useRef(true);

  const seoSummary = useMemo(
    () =>
      analyzeArticleSeo({
        title,
        metaTitle: seo.metaTitle,
        metaDescription: seo.metaDescription,
        excerpt,
        slug: seo.slug,
        focusKeyword: seo.focusKeyword,
        contentHtml,
        coverImageUrl: coverMedia?.url,
        coverAlt: coverMedia?.alt || coverCaption,
      }),
    [title, seo, excerpt, contentHtml, coverMedia, coverCaption]
  );

  const readingMin = Math.max(1, Math.ceil(wordCount / 210));

  // Debounced auto-save for DRAFT articles (2.5s after last edit)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!title.trim()) return;

    if (status !== "DRAFT") {
      setAutoSaveState("dirty");
      return;
    }

    setAutoSaveState("dirty");
    const timer = setTimeout(async () => {
      setAutoSaveState("saving");
      try {
        const res = await fetch(
          articleId ? `/api/admin/articles/${articleId}` : "/api/admin/articles",
          {
            method: articleId ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: title.trim(),
              slug: seo.slug.trim() || undefined,
              excerpt: excerpt.trim() || null,
              contentJson,
              contentHtml,
              status: "DRAFT",
              isFeaturedHero,
              isEditorsPick,
              editorsPickOrder,
              categoryId,
              authorId,
              coverMediaId: coverMedia?.id || null,
              coverCaption: coverCaption.trim() || null,
              tags: tagsInput
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
              focusKeyword: seo.focusKeyword.trim() || null,
              metaTitle: seo.metaTitle.trim() || null,
              metaDescription: seo.metaDescription.trim() || null,
              canonicalUrl: seo.canonicalUrl.trim() || null,
              ogTitle: seo.ogTitle.trim() || null,
              ogDescription: seo.ogDescription.trim() || null,
              ogImageUrl: seo.ogImageUrl.trim() || null,
              noIndex: seo.noIndex,
              noFollow: seo.noFollow,
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const saved = data.article;
          if (!articleId) {
            setArticleId(saved.id);
            setSeo((prev) => ({ ...prev, slug: saved.slug }));
            window.history.replaceState(
              null,
              "",
              `/admin/articles/${saved.id}/edit`
            );
          }
          setAutoSaveState("saved");
          setLastSavedAt(
            new Date().toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
        }
      } catch {
        // Silent retry on next edit
      }
    }, 2500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    title,
    excerpt,
    contentHtml,
    coverMedia,
    coverCaption,
    categoryId,
    authorId,
    tagsInput,
    seo,
  ]);

  const handleSave = async (nextStatus?: "DRAFT" | "SCHEDULED" | "PUBLISHED") => {
    if (!title.trim()) {
      setError("Judul berita wajib diisi terlebih dahulu.");
      return;
    }
    const targetStatus = nextStatus ?? status;
    setSaving(true);
    setError("");
    setToast("");

    const payload = {
      title: title.trim(),
      slug: seo.slug.trim() || undefined,
      excerpt: excerpt.trim() || null,
      contentJson,
      contentHtml,
      status: targetStatus,
      scheduledAt:
        targetStatus === "SCHEDULED" && scheduledAt
          ? new Date(scheduledAt).toISOString()
          : null,
      isFeaturedHero,
      isEditorsPick,
      editorsPickOrder,
      categoryId,
      authorId,
      coverMediaId: coverMedia?.id || null,
      coverCaption: coverCaption.trim() || null,
      tags: tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      focusKeyword: seo.focusKeyword.trim() || null,
      metaTitle: seo.metaTitle.trim() || null,
      metaDescription: seo.metaDescription.trim() || null,
      canonicalUrl: seo.canonicalUrl.trim() || null,
      ogTitle: seo.ogTitle.trim() || null,
      ogDescription: seo.ogDescription.trim() || null,
      ogImageUrl: seo.ogImageUrl.trim() || null,
      noIndex: seo.noIndex,
      noFollow: seo.noFollow,
    };

    try {
      const res = await fetch(
        articleId ? `/api/admin/articles/${articleId}` : "/api/admin/articles",
        {
          method: articleId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan artikel");
        return;
      }

      const saved = data.article;
      setStatus(saved.status);
      setSeo((prev) => ({ ...prev, slug: saved.slug }));
      setAutoSaveState("saved");
      setLastSavedAt(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );

      if (!articleId) {
        setArticleId(saved.id);
        router.replace(`/admin/articles/${saved.id}/edit`);
      }

      setToast(
        saved.status === "PUBLISHED"
          ? "Artikel berhasil diterbitkan!"
          : saved.status === "SCHEDULED"
            ? "Artikel dijadwalkan untuk terbit."
            : "Draf tersimpan."
      );
      setTimeout(() => setToast(""), 3500);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* Minimal Distraction-Free Medium Top Bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#efefef] bg-white/95 px-4 py-3 backdrop-blur sm:px-8">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/articles"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Artikel</span>
          </Link>
          <span className="h-4 w-px bg-[#e5e5e5]" />
          <span className="text-xs text-[#737373]">
            {status === "PUBLISHED"
              ? "Terbit"
              : status === "SCHEDULED"
                ? "Terjadwal"
                : "Draf"}{" "}
            · {wordCount} kata · {readingMin} menit baca
          </span>
          {autoSaveState === "saving" && (
            <span className="text-[11px] text-[#737373]">
              Menyimpan otomatis...
            </span>
          )}
          {autoSaveState === "saved" && lastSavedAt && (
            <span className="text-[11px] text-emerald-700">
              Tersimpan otomatis · {lastSavedAt}
            </span>
          )}
          {autoSaveState === "dirty" && status !== "DRAFT" && (
            <span className="text-[11px] text-amber-700">
              Perubahan belum diperbarui
            </span>
          )}
          {toast && (
            <span className="rounded bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
              {toast}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* SEO Score Pill */}
          <button
            type="button"
            onClick={() => setSeoOpen(true)}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
              seoSummary.score >= 80
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : seoSummary.score >= 55
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-[#e5e5e5] bg-white text-[#111111] hover:border-[#111111]"
            }`}
          >
            <SearchCheck className="h-3.5 w-3.5" />
            SEO {seoSummary.score}
          </button>

          {/* Article Metadata Drawer */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 border border-[#e5e5e5] px-3 py-1.5 text-xs font-medium text-[#111111] hover:border-[#111111]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Pengaturan
          </button>

          {articleId && (
            <Link
              href={`/admin/articles/${articleId}/preview`}
              target="_blank"
              className="inline-flex items-center gap-1.5 border border-[#e5e5e5] px-3 py-1.5 text-xs font-medium text-[#111111] hover:border-[#111111]"
              title="Pratinjau tampilan publik sebelum terbit"
            >
              <Eye className="h-3.5 w-3.5" />
              Pratinjau
            </Link>
          )}

          {articleId && status === "PUBLISHED" && seo.slug && (
            <a
              href={`${siteUrl.replace(/\/+$/, "")}/berita/${seo.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[#e5e5e5] px-2.5 py-1.5 text-xs font-medium text-[#525252] hover:border-[#111111] hover:text-[#111111]"
              title="Lihat artikel terbit"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("DRAFT")}
            className="inline-flex items-center gap-1.5 border border-[#e5e5e5] px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Draf
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("PUBLISHED")}
            className="inline-flex items-center gap-1.5 bg-[#111111] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {status === "PUBLISHED" ? "Perbarui" : "Terbitkan"}
          </button>
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-4 max-w-[740px] border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Medium Distraction-Free Centered Editorial Canvas */}
      <div className="mx-auto max-w-[740px] px-4 py-10 sm:px-6">
        {/* Cover Photography Dropzone */}
        <div className="mb-8">
          {coverMedia ? (
            <div className="group relative">
              <img
                src={coverMedia.url}
                alt={coverMedia.alt || title}
                className="max-h-[420px] w-full object-cover"
              />
              <div className="absolute right-3 top-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setCoverPickerOpen(true)}
                  className="bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#111111] shadow"
                >
                  Ganti Foto
                </button>
                <button
                  type="button"
                  onClick={() => setCoverMedia(null)}
                  className="bg-white/95 p-1.5 text-red-600 shadow"
                  title="Hapus foto utama"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                value={coverCaption}
                onChange={(e) => setCoverCaption(e.target.value)}
                placeholder="Tambahkan keterangan foto / kredit fotografer (opsional)..."
                className="mt-2 w-full bg-transparent text-center text-xs text-[#737373] outline-none placeholder:text-[#a3a3a3]"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCoverPickerOpen(true)}
              className="flex w-full items-center justify-center gap-2 border border-dashed border-[#d4d4d4] bg-[#fafafa] py-8 text-xs font-medium text-[#737373] transition-colors hover:border-[#111111] hover:text-[#111111]"
            >
              <ImageIcon className="h-4 w-4" />
              <span>Tambahkan Foto Utama Berita (Cover)</span>
            </button>
          )}
        </div>

        {/* Inline Serif Title & Excerpt */}
        <textarea
          rows={2}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Judul Berita..."
          className="w-full resize-none bg-transparent font-serif text-4xl font-bold leading-[1.12] tracking-[-0.02em] text-[#111111] outline-none placeholder:text-[#c4c4c4] sm:text-[2.75rem]"
        />

        <textarea
          rows={2}
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Tulis ringkasan singkat (deck) yang tampil di bawah judul..."
          className="mt-2 mb-6 w-full resize-none bg-transparent font-serif text-xl leading-relaxed text-[#525252] outline-none placeholder:text-[#c4c4c4]"
        />

        {/* Medium WYSIWYG TipTap Editor */}
        <MediumEditor
          initialContent={initial.contentJson}
          initialHtml={initial.contentHtml}
          onChange={({ json, html, wordCount: wc }) => {
            setContentJson(json);
            setContentHtml(html);
            setWordCount(wc);
          }}
        />
      </div>

      {/* Article Settings Slide-over Drawer */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e5e5e5] px-6 py-4">
              <h2 className="font-serif text-xl font-bold">
                Pengaturan Artikel
              </h2>
              <button type="button" onClick={() => setSettingsOpen(false)}>
                <X className="h-5 w-5 text-[#737373]" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Rubrik / Kategori
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full border border-[#e5e5e5] bg-white px-3 py-2 text-sm outline-none focus:border-[#111111]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Penulis / Redaksi (Byline)
                </label>
                <select
                  value={authorId}
                  onChange={(e) => setAuthorId(e.target.value)}
                  className="w-full border border-[#e5e5e5] bg-white px-3 py-2 text-sm outline-none focus:border-[#111111]"
                >
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Tag / Topik (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="warteg, ukm, jakarta, ekonomi"
                  className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
                />
              </div>

              <div className="border-t border-[#e5e5e5] pt-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.1em] text-[#737373]">
                  Kurasi Beranda Gazeta
                </p>
                <label className="flex items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={isFeaturedHero}
                    onChange={(e) => setIsFeaturedHero(e.target.checked)}
                  />
                  Jadikan Berita Utama (Hero Besar)
                </label>

                <label className="mt-3 flex items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={isEditorsPick}
                    onChange={(e) => setIsEditorsPick(e.target.checked)}
                  />
                  Tampilkan di Pilihan Redaksi (Sidebar)
                </label>

                {isEditorsPick && (
                  <div className="mt-2 pl-6">
                    <label className="mb-1 block text-xs text-[#737373]">
                      Urutan Pilihan Redaksi (1–4)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={editorsPickOrder}
                      onChange={(e) =>
                        setEditorsPickOrder(Number(e.target.value) || 1)
                      }
                      className="w-24 border border-[#e5e5e5] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}
              </div>

              <div className="border-t border-[#e5e5e5] pt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-[#737373]">
                  Jadwal Terbit (Opsional)
                </p>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full border border-[#e5e5e5] px-3 py-2 text-xs"
                />
                {scheduledAt && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      handleSave("SCHEDULED");
                    }}
                    className="mt-2 w-full border border-[#111111] py-2 text-xs font-semibold uppercase tracking-[0.08em] hover:bg-[#111111] hover:text-white"
                  >
                    Jadwalkan Terbit
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Per-Article SEO Drawer */}
      <ArticleSeoDrawer
        open={seoOpen}
        onClose={() => setSeoOpen(false)}
        title={title}
        excerpt={excerpt}
        contentHtml={contentHtml}
        coverImageUrl={coverMedia?.url}
        coverAlt={coverMedia?.alt || coverCaption}
        siteUrl={siteUrl}
        values={seo}
        onChange={setSeo}
      />

      {/* Cover Image Picker */}
      <MediaPickerModal
        open={coverPickerOpen}
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(media) => {
          setCoverMedia(media);
          if (!coverCaption && media.caption) setCoverCaption(media.caption);
        }}
      />
    </div>
  );
}
