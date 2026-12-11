import React from "react";
import { getNavigationData } from "@/lib/queries";
import { getSiteSettings } from "@/lib/seo";
import { formatIndonesianDate } from "@/lib/reading-time";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { AdSlot } from "@/components/editorial/AdSlot";

export async function PublicShell({
  children,
  showHeaderAd = true,
}: {
  children: React.ReactNode;
  showHeaderAd?: boolean;
}) {
  const [settings, nav] = await Promise.all([
    getSiteSettings(),
    getNavigationData(),
  ]);

  const dateLabel = formatIndonesianDate(new Date(), "masthead");

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <SiteHeader
        mastheadText={settings.mastheadText}
        tagline={settings.tagline}
        dateLabel={dateLabel}
        primaryCategories={nav.primaryCategories}
        secondaryCategories={nav.secondaryCategories}
      />
      {showHeaderAd && (
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="border-b border-[var(--border)] py-6">
            <AdSlot position="HEADER_LEADERBOARD" />
          </div>
        </div>
      )}
      <main className="flex-1">{children}</main>
      <SiteFooter
        mastheadText={settings.mastheadText}
        tagline={settings.tagline}
        orgAddress={settings.orgAddress}
        orgEmail={settings.orgEmail}
        primaryCategories={nav.primaryCategories}
        footerPages={nav.footerPages}
      />
    </div>
  );
}
