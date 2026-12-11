"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Save, Loader2, Check, ExternalLink } from "lucide-react";

interface SettingsForm {
  siteName: string;
  mastheadText: string;
  tagline: string;
  siteUrl: string;
  titleTemplate: string;
  defaultMetaTitle: string;
  defaultMetaDesc: string;
  defaultKeywords: string;
  defaultOgImageUrl: string;
  googleVerification: string;
  bingVerification: string;
  gaMeasurementId: string;
  gtmContainerId: string;
  robotsTxt: string;
  orgName: string;
  orgAddress: string;
  orgEmail: string;
  orgSocialLinks: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    youtube?: string;
  };
  currentPassword: string;
  newPassword: string;
}

export default function AdminSeoSettingsPage() {
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((data) => {
        const s = data.settings;
        setForm({
          siteName: s.siteName || "Kowantara News",
          mastheadText: s.mastheadText || "Kowantara",
          tagline: s.tagline || "",
          siteUrl: s.siteUrl || "http://localhost:4949",
          titleTemplate: s.titleTemplate || "%s | Kowantara News",
          defaultMetaTitle: s.defaultMetaTitle || "",
          defaultMetaDesc: s.defaultMetaDesc || "",
          defaultKeywords: s.defaultKeywords || "",
          defaultOgImageUrl: s.defaultOgImageUrl || "",
          googleVerification: s.googleVerification || "",
          bingVerification: s.bingVerification || "",
          gaMeasurementId: s.gaMeasurementId || "",
          gtmContainerId: s.gtmContainerId || "",
          robotsTxt: s.robotsTxt || "",
          orgName: s.orgName || "Kowantara News",
          orgAddress: s.orgAddress || "",
          orgEmail: s.orgEmail || "redaksi@kowantaranews.com",
          orgSocialLinks: s.orgSocialLinks || {},
          currentPassword: "",
          newPassword: "",
        });
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan pengaturan");
        return;
      }
      setSaved(true);
      setForm((prev) =>
        prev ? { ...prev, currentPassword: "", newPassword: "" } : prev
      );
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return (
      <AdminShell title="Pengaturan SEO Global">
        <div className="py-16 text-center text-xs text-[#737373]">Memuat...</div>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Pengaturan SEO Global"
      subtitle="Atur template judul, meta default, verifikasi Google Search Console, GA4, NewsMediaOrganization JSON-LD, dan robots.txt."
      actions={
        <div className="flex items-center gap-2">
          <a
            href={`${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949").replace(/\/+$/, "")}/sitemap.xml`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-[#e5e5e5] bg-white px-3 py-2 text-xs font-medium hover:border-[#111111]"
          >
            sitemap.xml <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={`${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949").replace(/\/+$/, "")}/news-sitemap.xml`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-[#e5e5e5] bg-white px-3 py-2 text-xs font-medium hover:border-[#111111]"
          >
            news-sitemap.xml <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={`${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949").replace(/\/+$/, "")}/robots.txt`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-[#e5e5e5] bg-white px-3 py-2 text-xs font-medium hover:border-[#111111]"
          >
            robots.txt <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      }
    >
      <form onSubmit={handleSave} className="max-w-4xl space-y-6">
        {error && (
          <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* 1. Brand & Identity */}
        <section className="space-y-4 border border-[#e5e5e5] bg-white p-6">
          <h2 className="font-serif text-lg font-bold">
            1. Identitas Situs & Masthead
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Nama Situs</label>
              <input
                type="text"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Teks Masthead (Logo Serif Tengah)
              </label>
              <input
                type="text"
                value={form.mastheadText}
                onChange={(e) =>
                  setForm({ ...form, mastheadText: e.target.value })
                }
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Tagline Header
              </label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                URL Situs Utama (Canonical Base)
              </label>
              <input
                type="url"
                value={form.siteUrl}
                onChange={(e) => setForm({ ...form, siteUrl: e.target.value })}
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
          </div>
        </section>

        {/* 2. Default Meta & OpenGraph */}
        <section className="space-y-4 border border-[#e5e5e5] bg-white p-6">
          <h2 className="font-serif text-lg font-bold">
            2. Meta Tag & OpenGraph Default
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Template Judul (gunakan %s)
              </label>
              <input
                type="text"
                value={form.titleTemplate}
                onChange={(e) =>
                  setForm({ ...form, titleTemplate: e.target.value })
                }
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Default OG Image URL (Opsional)
              </label>
              <input
                type="text"
                value={form.defaultOgImageUrl}
                onChange={(e) =>
                  setForm({ ...form, defaultOgImageUrl: e.target.value })
                }
                placeholder="Kosongkan untuk generator OG editorial otomatis"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Default Meta Title (Halaman Beranda)
            </label>
            <input
              type="text"
              value={form.defaultMetaTitle}
              onChange={(e) =>
                setForm({ ...form, defaultMetaTitle: e.target.value })
              }
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Default Meta Description
            </label>
            <textarea
              rows={3}
              value={form.defaultMetaDesc}
              onChange={(e) =>
                setForm({ ...form, defaultMetaDesc: e.target.value })
              }
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Default Keywords (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={form.defaultKeywords}
              onChange={(e) =>
                setForm({ ...form, defaultKeywords: e.target.value })
              }
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
        </section>

        {/* 3. Search Console, Analytics & Robots.txt */}
        <section className="space-y-4 border border-[#e5e5e5] bg-white p-6">
          <h2 className="font-serif text-lg font-bold">
            3. Google Search Console, Analytics & Robots.txt
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Google Site Verification Code
              </label>
              <input
                type="text"
                value={form.googleVerification}
                onChange={(e) =>
                  setForm({ ...form, googleVerification: e.target.value })
                }
                placeholder="kode meta google-site-verification"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Bing Webmaster Verification Code
              </label>
              <input
                type="text"
                value={form.bingVerification}
                onChange={(e) =>
                  setForm({ ...form, bingVerification: e.target.value })
                }
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Google Analytics 4 (Measurement ID)
              </label>
              <input
                type="text"
                value={form.gaMeasurementId}
                onChange={(e) =>
                  setForm({ ...form, gaMeasurementId: e.target.value })
                }
                placeholder="G-XXXXXXXXXX"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Google Tag Manager ID (Opsional)
              </label>
              <input
                type="text"
                value={form.gtmContainerId}
                onChange={(e) =>
                  setForm({ ...form, gtmContainerId: e.target.value })
                }
                placeholder="GTM-XXXXXXX"
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Aturan robots.txt
            </label>
            <textarea
              rows={5}
              value={form.robotsTxt}
              onChange={(e) => setForm({ ...form, robotsTxt: e.target.value })}
              className="w-full border border-[#e5e5e5] font-mono text-xs p-3 outline-none focus:border-[#111111]"
            />
          </div>
        </section>

        {/* 4. NewsMediaOrganization JSON-LD */}
        <section className="space-y-4 border border-[#e5e5e5] bg-white p-6">
          <h2 className="font-serif text-lg font-bold">
            4. Data Organisasi Media (JSON-LD & Footer)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Nama Penerbit
              </label>
              <input
                type="text"
                value={form.orgName}
                onChange={(e) => setForm({ ...form, orgName: e.target.value })}
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Email Redaksi
              </label>
              <input
                type="email"
                value={form.orgEmail}
                onChange={(e) => setForm({ ...form, orgEmail: e.target.value })}
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Alamat Redaksi
            </label>
            <input
              type="text"
              value={form.orgAddress}
              onChange={(e) => setForm({ ...form, orgAddress: e.target.value })}
              className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
          </div>
        </section>

        {/* 5. Admin Password */}
        <section className="space-y-4 border border-[#e5e5e5] bg-white p-6">
          <h2 className="font-serif text-lg font-bold">
            5. Ganti Password Admin (Opsional)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Password Saat Ini
              </label>
              <input
                type="password"
                value={form.currentPassword}
                onChange={(e) =>
                  setForm({ ...form, currentPassword: e.target.value })
                }
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Password Baru (min. 8 karakter)
              </label>
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) =>
                  setForm({ ...form, newPassword: e.target.value })
                }
                className="w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
              />
            </div>
          </div>
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#111111] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saved ? "Pengaturan SEO Tersimpan!" : "Simpan Semua Pengaturan"}
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
