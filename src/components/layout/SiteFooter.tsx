import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NavCategory } from "./SiteHeader";

interface SiteFooterProps {
  mastheadText: string;
  tagline: string;
  orgAddress: string;
  orgEmail: string;
  primaryCategories: NavCategory[];
  footerPages: { id: string; title: string; slug: string }[];
}

export function SiteFooter({
  mastheadText,
  tagline,
  orgAddress,
  orgEmail,
  primaryCategories,
  footerPages,
}: SiteFooterProps) {
  const year = new Date().getFullYear();

  const socialLinks = [
    { label: "Instagram", href: "https://instagram.com/kowantaranews" },
    { label: "X / Twitter", href: "https://x.com/kowantaranews" },
    { label: "Facebook", href: "https://facebook.com/kowantaranews" },
    { label: "YouTube", href: "https://youtube.com/@kowantaranews" },
  ];

  return (
    <footer className="mt-20 bg-[#0a0a0a] text-[#f5f5f3]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Upper Editorial Directory */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-14 md:grid-cols-12 lg:py-16">
          {/* Col 1: Editorial Statement & Contact */}
          <div className="col-span-2 flex flex-col justify-between md:col-span-4 md:pr-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                {tagline}
              </p>
              <p className="mt-4 font-serif text-lg italic leading-relaxed text-neutral-200">
                &ldquo;Mengabarkan dinamika nasional, ekonomi kerakyatan, UMKM,
                dan suara Komunitas Warung Nusantara secara independen.&rdquo;
              </p>
            </div>
            <div className="mt-8 text-xs text-neutral-500">
              <p className="leading-relaxed">{orgAddress}</p>
              <a
                href={`mailto:${orgEmail}`}
                className="mt-1.5 inline-block text-neutral-300 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
              >
                {orgEmail}
              </a>
            </div>
          </div>

          {/* Col 2: Rubrik */}
          <div className="col-span-1 md:col-span-3 md:pl-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
              Rubrik
            </p>
            <ul className="mt-5 space-y-2.5 text-[13px] text-neutral-300">
              {primaryCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/rubrik/${cat.slug}`}
                    className="transition-colors hover:text-white"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/video"
                  className="text-neutral-400 transition-colors hover:text-white"
                >
                  Video TV
                </Link>
              </li>
              <li>
                <Link
                  href="/indeks"
                  className="text-neutral-400 transition-colors hover:text-white"
                >
                  Indeks Berita
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Redaksi */}
          <div className="col-span-1 md:col-span-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
              Redaksi
            </p>
            <ul className="mt-5 space-y-2.5 text-[13px] text-neutral-300">
              {footerPages.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/${p.slug}`}
                    className="transition-colors hover:text-white"
                  >
                    {p.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/cari"
                  className="text-neutral-400 transition-colors hover:text-white"
                >
                  Pencarian Arsip
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Social Editorial Links */}
          <div className="col-span-2 md:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
              Ikuti Kami
            </p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-neutral-300 md:flex-col md:gap-y-2.5">
              {socialLinks.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 transition-colors hover:text-white"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-neutral-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Monumental Full-Width Editorial Masthead Display */}
        <div className="border-t border-white/10 py-8 sm:py-10">
          <Link
            href="/"
            aria-label={mastheadText}
            className="block select-none text-center font-masthead text-[clamp(3.25rem,11.5vw,9.25rem)] font-black leading-[0.88] tracking-[-0.04em] text-white/95 transition-opacity hover:opacity-85"
          >
            {mastheadText}
          </Link>
        </div>

        {/* Ultra-Clean Bottom Colophon */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-5 text-[11px] text-neutral-500 sm:flex-row">
          <p>© {year} Kowantara News</p>
          <p className="hidden text-center uppercase tracking-[0.14em] text-neutral-600 lg:block">
            Komunitas Warung Nusantara · Jakarta
          </p>
          <div className="flex items-center gap-4">
            <a href="/rss.xml" className="transition-colors hover:text-neutral-200">
              RSS
            </a>
            <a
              href="/sitemap.xml"
              className="transition-colors hover:text-neutral-200"
            >
              Sitemap
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
