"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Star,
  FolderTree,
  Users,
  BookOpen,
  Image as ImageIcon,
  SearchCheck,
  ArrowRightLeft,
  Mail,
  DownloadCloud,
  ExternalLink,
  LogOut,
  PenSquare,
  Megaphone,
  PlaySquare,
  Inbox,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/admin/articles", label: "Artikel Berita", icon: FileText },
  { href: "/admin/videos", label: "Video YouTube", icon: PlaySquare },
  { href: "/admin/curation", label: "Kurasi Beranda", icon: Star },
  { href: "/admin/ads", label: "Iklan & Sponsor", icon: Megaphone },
  { href: "/admin/messages", label: "Pesan Masuk", icon: Inbox },
  { href: "/admin/categories", label: "Rubrik & Nav", icon: FolderTree },
  { href: "/admin/authors", label: "Penulis Redaksi", icon: Users },
  { href: "/admin/pages", label: "Halaman Pers", icon: BookOpen },
  { href: "/admin/media", label: "Pustaka Media", icon: ImageIcon },
  { href: "/admin/settings/seo", label: "Pengaturan SEO", icon: SearchCheck },
  { href: "/admin/redirects", label: "Redirect 301", icon: ArrowRightLeft },
  { href: "/admin/subscribers", label: "Pelanggan", icon: Mail },
  { href: "/admin/import", label: "Impor WordPress", icon: DownloadCloud },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-[#fafafa] text-[#111111]">
      {/* Fixed Editorial Admin Sidebar */}
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-[#e5e5e5] bg-white">
        <div className="border-b border-[#e5e5e5] px-5 py-5">
          <Link
            href="/admin"
            className="font-masthead text-2xl font-black tracking-tight text-[#111111]"
          >
            Kowantara
          </Link>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#737373]">
            CMS Redaksi
          </p>
        </div>

        <div className="px-3 pt-4">
          <Link
            href="/admin/articles/new"
            className="flex w-full items-center justify-center gap-2 bg-[#111111] px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90"
          >
            <PenSquare className="h-3.5 w-3.5" />
            Tulis Berita Baru
          </Link>
        </div>

        <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#111111] text-white"
                    : "text-[#525252] hover:bg-[#f4f4f4] hover:text-[#111111]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#e5e5e5] p-3 space-y-1">
          <a
            href={process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#525252] hover:bg-[#f4f4f4] hover:text-[#111111]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Lihat Situs Publik
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e5e5] bg-white/95 px-8 py-5 backdrop-blur">
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#111111]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#737373]">{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2.5">{actions}</div>}
        </header>

        <main className="p-8">{children}</main>
      </div>
    </div>
  );
}
