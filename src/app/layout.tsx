import type { Metadata } from "next";
import { Newsreader, Playfair_Display, Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import {
  buildBaseMetadata,
  getSiteSettings,
  buildNewsMediaOrgJsonLd,
  buildWebsiteSearchJsonLd,
  safeJsonLd,
  isValidGaMeasurementId,
} from "@/lib/seo";
import { ReaderPreferencesProvider } from "@/components/providers/ReaderPreferencesProvider";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["700", "800", "900"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  return buildBaseMetadata();
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const orgJsonLd = buildNewsMediaOrgJsonLd(settings);
  const websiteJsonLd = buildWebsiteSearchJsonLd(settings);

  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${newsreader.variable} ${playfair.variable} ${inter.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kowantara_theme');if(t==='dark'){document.documentElement.classList.add('dark');}var s=localStorage.getItem('kowantara_font_scale');if(s){document.documentElement.style.setProperty('--reader-font-scale',s);}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteJsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--ink)] antialiased">
        <ReaderPreferencesProvider>{children}</ReaderPreferencesProvider>

        {isValidGaMeasurementId(settings.gaMeasurementId) && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(settings.gaMeasurementId!.trim())}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', ${JSON.stringify(settings.gaMeasurementId!.trim())});`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
