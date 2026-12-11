"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronDown,
  Menu,
  X,
  Sun,
  Moon,
  SlidersHorizontal,
  Mail,
  Check,
} from "lucide-react";
import { useReaderPreferences } from "@/components/providers/ReaderPreferencesProvider";

export interface NavCategory {
  id: string;
  name: string;
  slug: string;
}

interface SiteHeaderProps {
  mastheadText: string;
  tagline: string;
  dateLabel: string;
  primaryCategories: NavCategory[];
  secondaryCategories: NavCategory[];
}

export function SiteHeader({
  mastheadText,
  tagline,
  dateLabel,
  primaryCategories,
  secondaryCategories,
}: SiteHeaderProps) {
  const router = useRouter();
  const { theme, toggleTheme, fontScale, setFontScale } = useReaderPreferences();

  const [rubrikOpen, setRubrikOpen] = useState(false);
  const [readerMenuOpen, setReaderMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [subEmail, setSubEmail] = useState("");
  const [subName, setSubName] = useState("");
  const [subState, setSubState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [subMessage, setSubMessage] = useState("");

  const rubrikRef = useRef<HTMLDivElement>(null);
  const readerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (rubrikRef.current && !rubrikRef.current.contains(e.target as Node)) {
        setRubrikOpen(false);
      }
      if (readerRef.current && !readerRef.current.contains(e.target as Node)) {
        setReaderMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/cari?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubState("loading");
    setSubMessage("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: subEmail, name: subName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubState("error");
        setSubMessage(data.error || "Gagal berlangganan");
      } else {
        setSubState("done");
        setSubMessage(data.message);
        setSubEmail("");
        setSubName("");
      }
    } catch {
      setSubState("error");
      setSubMessage("Koneksi gagal. Silakan coba lagi.");
    }
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full bg-[var(--bg)]/95 backdrop-blur-md transition-shadow duration-200 ${
          scrolled ? "shadow-[0_1px_0_0_var(--border)]" : ""
        }`}
      >
        {/* Top Gazeta Masthead Row */}
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div
            className={`grid grid-cols-3 items-center transition-all duration-200 ${
              scrolled ? "py-2.5 md:py-3" : "py-5 md:py-7"
            }`}
          >
            {/* Left: Date + Tagline (desktop) / Mobile Menu */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex items-center justify-center p-1.5 text-[var(--ink)] md:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden md:block">
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  {dateLabel}
                </p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  {tagline}
                </p>
              </div>
            </div>

            {/* Center: Iconic Bold Serif Masthead */}
            <div className="text-center">
              <Link
                href="/"
                className={`font-masthead font-black tracking-[-0.03em] text-[var(--ink)] transition-all duration-200 hover:opacity-80 ${
                  scrolled
                    ? "text-2xl sm:text-3xl"
                    : "text-3xl sm:text-4xl md:text-[2.75rem]"
                }`}
              >
                {mastheadText}
              </Link>
            </div>

            {/* Right: Subscribe + Search + Reader Preferences */}
            <div className="flex items-center justify-end gap-3 sm:gap-5">
              <button
                type="button"
                onClick={() => {
                  setSubState("idle");
                  setSubMessage("");
                  setSubscribeOpen(true);
                }}
                className="hidden items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink)] transition-opacity hover:opacity-70 sm:inline-flex"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Berlangganan</span>
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center justify-center p-1.5 text-[var(--ink)] transition-opacity hover:opacity-70"
                aria-label="Cari berita"
                title="Cari berita"
              >
                <Search className="h-4 w-4" />
              </button>

              <div className="relative" ref={readerRef}>
                <button
                  type="button"
                  onClick={() => setReaderMenuOpen((v) => !v)}
                  className="inline-flex items-center justify-center p-1.5 text-[var(--ink)] transition-opacity hover:opacity-70"
                  aria-label="Pengaturan tampilan & baca"
                  title="Tampilan & Ukuran Huruf"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>

                {readerMenuOpen && (
                  <div className="absolute right-0 top-10 z-50 w-60 border border-[var(--border)] bg-[var(--bg)] p-4 shadow-lg">
                    <p className="editorial-kicker mb-3">Tampilan Pembaca</p>
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                      <span className="text-xs text-[var(--ink-secondary)]">
                        Mode Warna
                      </span>
                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="inline-flex items-center gap-1.5 border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
                      >
                        {theme === "dark" ? (
                          <>
                            <Sun className="h-3.5 w-3.5" /> Terang
                          </>
                        ) : (
                          <>
                            <Moon className="h-3.5 w-3.5" /> Gelap
                          </>
                        )}
                      </button>
                    </div>
                    <div className="pt-3">
                      <span className="mb-2 block text-xs text-[var(--ink-secondary)]">
                        Ukuran Teks Artikel
                      </span>
                      <div className="grid grid-cols-4 gap-1">
                        {[
                          { label: "A-", value: 0.92 as const },
                          { label: "A", value: 1 as const },
                          { label: "A+", value: 1.15 as const },
                          { label: "A++", value: 1.3 as const },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setFontScale(opt.value)}
                            className={`border py-1 text-xs font-medium transition-colors ${
                              fontScale === opt.value
                                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                                : "border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Gazeta Crisp Horizontal Category Navigation */}
          <nav
            aria-label="Navigasi Rubrik Utama"
            className="hidden border-y border-[var(--border)] md:block"
          >
            <div
              className={`flex items-center justify-center gap-7 transition-all duration-200 ${
                scrolled ? "py-2" : "py-3"
              }`}
            >
              {primaryCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/rubrik/${cat.slug}`}
                  className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                >
                  {cat.name}
                </Link>
              ))}

              {secondaryCategories.length > 0 && (
                <div className="relative" ref={rubrikRef}>
                  <button
                    type="button"
                    onClick={() => setRubrikOpen((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                  >
                    <span>Rubrik</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>

                  {rubrikOpen && (
                    <div className="absolute right-0 top-9 z-50 w-[440px] border border-[var(--border)] bg-[var(--bg)] p-5 shadow-xl">
                      <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
                        <span className="editorial-kicker">Semua Rubrik Kowantara</span>
                        <Link
                          href="/indeks"
                          onClick={() => setRubrikOpen(false)}
                          className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink)] hover:underline"
                        >
                          Indeks Berita →
                        </Link>
                      </div>
                      <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
                        {secondaryCategories.map((cat) => (
                          <Link
                            key={cat.id}
                            href={`/rubrik/${cat.slug}`}
                            onClick={() => setRubrikOpen(false)}
                            className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:underline"
                          >
                            {cat.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Link
                href="/video"
                className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
              >
                Video
              </Link>

              <Link
                href="/indeks"
                className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
              >
                Indeks
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto bg-[var(--bg)] p-6">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <span className="font-masthead text-2xl font-black">
                {mastheadText}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              {dateLabel}
            </p>
            <div className="mt-5 flex flex-col gap-3 border-b border-[var(--border)] pb-5">
              <span className="editorial-kicker">Rubrik Utama</span>
              {primaryCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/rubrik/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif text-lg font-semibold text-[var(--ink)]"
                >
                  {cat.name}
                </Link>
              ))}
              <Link
                href="/indeks"
                onClick={() => setMobileMenuOpen(false)}
                className="font-serif text-lg font-semibold text-[var(--ink-secondary)]"
              >
                Indeks Berita
              </Link>
            </div>
            {secondaryCategories.length > 0 && (
              <div className="mt-5 flex flex-col gap-2.5 pb-6">
                <span className="editorial-kicker">Rubrik Lainnya</span>
                <div className="grid grid-cols-2 gap-2">
                  {secondaryCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/rubrik/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-sm text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSubscribeOpen(true);
              }}
              className="mt-auto w-full border border-[var(--ink)] bg-[var(--ink)] py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--bg)]"
            >
              Berlangganan Buletin
            </button>
          </div>
        </div>
      )}

      {/* Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-24">
          <div className="w-full max-w-xl border border-[var(--border)] bg-[var(--bg)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="editorial-kicker">Pencarian Berita</span>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Tutup pencarian"
              >
                <X className="h-4 w-4 text-[var(--ink-muted)]" />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita, tokoh, topik warteg, ekonomi..."
                className="flex-1 border border-[var(--border)] bg-transparent px-4 py-3 font-serif text-lg text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
              <button
                type="submit"
                className="bg-[var(--ink)] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--bg)] hover:opacity-90"
              >
                Cari
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Newsletter Subscribe Modal */}
      {subscribeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg)] p-7 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="editorial-kicker">Buletin Harian</p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--ink)]">
                  Ringkasan Berita {mastheadText}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSubscribeOpen(false)}
                aria-label="Tutup"
              >
                <X className="h-4 w-4 text-[var(--ink-muted)]" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Dapatkan laporan pilihan redaksi seputar berita nasional, ekonomi UKM,
              dan komunitas Kowantara langsung ke kotak masuk Anda.
            </p>

            {subState === "done" ? (
              <div className="mt-5 flex items-start gap-2.5 border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--ink)]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{subMessage}</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-5 space-y-3">
                <input
                  type="text"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="Nama lengkap (opsional)"
                  className="w-full border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
                <input
                  type="email"
                  required
                  value={subEmail}
                  onChange={(e) => setSubEmail(e.target.value)}
                  placeholder="alamat@email.com"
                  className="w-full border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
                {subState === "error" && (
                  <p className="text-xs text-red-600">{subMessage}</p>
                )}
                <button
                  type="submit"
                  disabled={subState === "loading"}
                  className="w-full bg-[var(--ink)] py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {subState === "loading" ? "Menyimpan..." : "Berlangganan Gratis"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
