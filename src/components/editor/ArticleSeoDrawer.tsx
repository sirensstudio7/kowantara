"use client";

import React, { useMemo, useState } from "react";
import { X, CheckCircle2, AlertCircle, XCircle, Globe, Smartphone } from "lucide-react";
import { analyzeArticleSeo } from "@/lib/seo-analyzer";

export interface ArticleSeoFields {
  slug: string;
  focusKeyword: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  noIndex: boolean;
  noFollow: boolean;
}

interface ArticleSeoDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  excerpt: string;
  contentHtml: string;
  coverImageUrl?: string | null;
  coverAlt?: string | null;
  siteUrl: string;
  values: ArticleSeoFields;
  onChange: (next: ArticleSeoFields) => void;
}

export function ArticleSeoDrawer({
  open,
  onClose,
  title,
  excerpt,
  contentHtml,
  coverImageUrl,
  coverAlt,
  siteUrl,
  values,
  onChange,
}: ArticleSeoDrawerProps) {
  const [serpMode, setSerpMode] = useState<"desktop" | "mobile">("desktop");

  const analysis = useMemo(
    () =>
      analyzeArticleSeo({
        title,
        metaTitle: values.metaTitle,
        metaDescription: values.metaDescription,
        excerpt,
        slug: values.slug,
        focusKeyword: values.focusKeyword,
        contentHtml,
        coverImageUrl,
        coverAlt,
      }),
    [title, values, excerpt, contentHtml, coverImageUrl, coverAlt]
  );

  if (!open) return null;

  const previewTitle = values.metaTitle || title || "Judul Berita Anda";
  const previewDesc =
    values.metaDescription ||
    excerpt ||
    "Ringkasan meta description akan tampil di hasil pencarian Google dan pratinjau WhatsApp/media sosial.";
  const previewSlug = values.slug || "url-berita-anda";
  const cleanSiteHost = siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");

  const scoreColor =
    analysis.score >= 80
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : analysis.score >= 55
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-red-50 text-red-800 border-red-200";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e5e5e5] px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="font-serif text-xl font-bold text-[#111111]">
              Pengaturan SEO Artikel
            </h2>
            <span
              className={`border px-2.5 py-0.5 text-xs font-bold ${scoreColor}`}
            >
              {analysis.score}/100 · {analysis.grade}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#737373] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Live Google SERP Preview */}
          <div className="border border-[#e5e5e5] bg-[#fafafa] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#737373]">
                Pratinjau Google Search (SERP)
              </span>
              <div className="flex border border-[#e5e5e5] bg-white">
                <button
                  type="button"
                  onClick={() => setSerpMode("desktop")}
                  className={`flex items-center gap-1 px-2 py-1 text-[11px] ${
                    serpMode === "desktop" ? "bg-[#111111] text-white" : ""
                  }`}
                >
                  <Globe className="h-3 w-3" /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setSerpMode("mobile")}
                  className={`flex items-center gap-1 px-2 py-1 text-[11px] ${
                    serpMode === "mobile" ? "bg-[#111111] text-white" : ""
                  }`}
                >
                  <Smartphone className="h-3 w-3" /> Mobile
                </button>
              </div>
            </div>

            <div
              className={`border border-[#e5e5e5] bg-white p-3.5 ${
                serpMode === "mobile" ? "max-w-[330px]" : ""
              }`}
            >
              <p className="truncate text-[12px] text-[#202124]">
                {cleanSiteHost} › berita › {previewSlug}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[17px] font-medium leading-snug text-[#1a0dab]">
                {previewTitle} | Kowantara News
              </p>
              <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#4d5156]">
                {previewDesc}
              </p>
            </div>
          </div>

          {/* Core SEO Inputs */}
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111111]">
                Focus Keyword (Kata Kunci Utama)
              </label>
              <input
                type="text"
                value={values.focusKeyword}
                onChange={(e) =>
                  onChange({ ...values, focusKeyword: e.target.value })
                }
                placeholder="mis. sertifikasi halal warteg"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111111]">
                URL Slug
              </label>
              <div className="flex items-center border border-[#e5e5e5] focus-within:border-[#111111]">
                <span className="bg-[#fafafa] px-2.5 py-2 text-xs text-[#737373]">
                  /berita/
                </span>
                <input
                  type="text"
                  value={values.slug}
                  onChange={(e) => onChange({ ...values, slug: e.target.value })}
                  placeholder="judul-artikel-ramah-seo"
                  className="flex-1 px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#737373]">
                Jika slug artikel terbit diubah, Redirect 301 otomatis dibuat.
              </p>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#111111]">
                  Meta Title (Opsional, default: Judul Artikel)
                </label>
                <span
                  className={`text-[11px] ${
                    previewTitle.length > 65
                      ? "text-red-600"
                      : previewTitle.length >= 45
                        ? "text-emerald-700"
                        : "text-[#737373]"
                  }`}
                >
                  {previewTitle.length}/65 karakter
                </span>
              </div>
              <input
                type="text"
                value={values.metaTitle}
                onChange={(e) =>
                  onChange({ ...values, metaTitle: e.target.value })
                }
                placeholder={title || "Judul khusus mesin pencari..."}
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#111111]">
                  Meta Description
                </label>
                <span
                  className={`text-[11px] ${
                    previewDesc.length > 165
                      ? "text-red-600"
                      : previewDesc.length >= 120
                        ? "text-emerald-700"
                        : "text-[#737373]"
                  }`}
                >
                  {previewDesc.length}/165 karakter
                </span>
              </div>
              <textarea
                rows={3}
                value={values.metaDescription}
                onChange={(e) =>
                  onChange({ ...values, metaDescription: e.target.value })
                }
                placeholder="Tulis ringkasan menarik 120–160 karakter untuk Google..."
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          {/* SEO Checklist */}
          <div className="border-t border-[#e5e5e5] pt-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.1em] text-[#111111]">
              Checklist Analisis SEO
            </h3>
            <ul className="space-y-2.5">
              {analysis.checks.map((c) => (
                <li key={c.id} className="flex items-start gap-2.5 text-xs">
                  {c.status === "pass" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : c.status === "warn" ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                  )}
                  <div>
                    <p className="font-semibold text-[#111111]">{c.label}</p>
                    <p className="text-[#525252]">{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* OpenGraph & Advanced Indexing */}
          <div className="space-y-3 border-t border-[#e5e5e5] pt-5">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#111111]">
              Social Card (OpenGraph / WhatsApp) & Indeksasi
            </h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#525252]">
                OG Title (Opsional)
              </label>
              <input
                type="text"
                value={values.ogTitle}
                onChange={(e) => onChange({ ...values, ogTitle: e.target.value })}
                placeholder="Default mengikuti Meta Title"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#525252]">
                OG Description (Opsional)
              </label>
              <textarea
                rows={2}
                value={values.ogDescription}
                onChange={(e) =>
                  onChange({ ...values, ogDescription: e.target.value })
                }
                placeholder="Default mengikuti Meta Description"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#525252]">
                Custom OG Image URL (Opsional)
              </label>
              <input
                type="text"
                value={values.ogImageUrl}
                onChange={(e) =>
                  onChange({ ...values, ogImageUrl: e.target.value })
                }
                placeholder="Default mengikuti Gambar Utama artikel"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#525252]">
                Canonical URL Override (Opsional)
              </label>
              <input
                type="text"
                value={values.canonicalUrl}
                onChange={(e) =>
                  onChange({ ...values, canonicalUrl: e.target.value })
                }
                placeholder="https://kowantaranews.com/berita/..."
                className="w-full border border-[#e5e5e5] px-3 py-2 text-xs outline-none focus:border-[#111111]"
              />
            </div>
            <div className="flex items-center gap-6 pt-1">
              <label className="flex items-center gap-2 text-xs text-[#111111]">
                <input
                  type="checkbox"
                  checked={values.noIndex}
                  onChange={(e) =>
                    onChange({ ...values, noIndex: e.target.checked })
                  }
                />
                <code>noindex</code> (sembunyikan dari Google)
              </label>
              <label className="flex items-center gap-2 text-xs text-[#111111]">
                <input
                  type="checkbox"
                  checked={values.noFollow}
                  onChange={(e) =>
                    onChange({ ...values, noFollow: e.target.checked })
                  }
                />
                <code>nofollow</code>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
