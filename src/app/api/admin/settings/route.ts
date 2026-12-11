import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession, hashPassword, verifyPassword } from "@/lib/auth";
import { DEFAULT_SITE_SETTINGS } from "@/lib/seo";
import { revalidatePublicSite } from "@/lib/revalidate";

const settingsSchema = z.object({
  siteName: z.string().min(1),
  mastheadText: z.string().min(1),
  tagline: z.string().min(1),
  siteUrl: z.string().url("URL situs harus valid (mis. https://kowantaranews.com)"),
  titleTemplate: z.string().min(1),
  defaultMetaTitle: z.string().min(1),
  defaultMetaDesc: z.string().min(1),
  defaultKeywords: z.string().default(""),
  defaultOgImageUrl: z.string().optional().nullable(),
  faviconUrl: z.string().optional().nullable(),
  googleVerification: z.string().optional().nullable(),
  bingVerification: z.string().optional().nullable(),
  gaMeasurementId: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => !v || !v.trim() || /^G-[A-Z0-9]{4,20}$/i.test(v.trim()),
      "Format GA4 Measurement ID tidak valid (contoh: G-XXXXXXXXXX)"
    ),
  gtmContainerId: z.string().optional().nullable(),
  robotsTxt: z.string().default("User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\n"),
  orgName: z.string().min(1),
  orgAddress: z.string().min(1),
  orgEmail: z.string().email("Email organisasi tidak valid"),
  orgSocialLinks: z
    .object({
      facebook: z.string().optional(),
      twitter: z.string().optional(),
      instagram: z.string().optional(),
      youtube: z.string().optional(),
    })
    .optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
});

export async function GET() {
  try {
    await requireAdminSession();
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "global" },
    });
    return NextResponse.json({
      settings: settings ?? DEFAULT_SITE_SETTINGS,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat pengaturan" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    // Optional admin password update
    if (d.newPassword && d.newPassword.trim().length > 0) {
      if (d.newPassword.length < 8) {
        return NextResponse.json(
          { error: "Password baru minimal 8 karakter" },
          { status: 400 }
        );
      }
      const admin = await prisma.adminUser.findUnique({
        where: { id: session.sub },
      });
      if (!admin || !d.currentPassword) {
        return NextResponse.json(
          { error: "Password saat ini wajib diisi untuk mengganti password" },
          { status: 400 }
        );
      }
      const ok = await verifyPassword(d.currentPassword, admin.passwordHash);
      if (!ok) {
        return NextResponse.json(
          { error: "Password saat ini tidak sesuai" },
          { status: 400 }
        );
      }
      const newHash = await hashPassword(d.newPassword);
      await prisma.adminUser.update({
        where: { id: admin.id },
        data: { passwordHash: newHash },
      });
    }

    const settings = await prisma.siteSettings.upsert({
      where: { id: "global" },
      update: {
        siteName: d.siteName.trim(),
        mastheadText: d.mastheadText.trim(),
        tagline: d.tagline.trim(),
        siteUrl: d.siteUrl.trim().replace(/\/+$/, ""),
        titleTemplate: d.titleTemplate.trim(),
        defaultMetaTitle: d.defaultMetaTitle.trim(),
        defaultMetaDesc: d.defaultMetaDesc.trim(),
        defaultKeywords: d.defaultKeywords.trim(),
        defaultOgImageUrl: d.defaultOgImageUrl?.trim() || null,
        faviconUrl: d.faviconUrl?.trim() || null,
        googleVerification: d.googleVerification?.trim() || null,
        bingVerification: d.bingVerification?.trim() || null,
        gaMeasurementId: d.gaMeasurementId?.trim() || null,
        gtmContainerId: d.gtmContainerId?.trim() || null,
        robotsTxt: d.robotsTxt,
        orgName: d.orgName.trim(),
        orgAddress: d.orgAddress.trim(),
        orgEmail: d.orgEmail.trim(),
        orgSocialLinks: d.orgSocialLinks ?? {},
      },
      create: {
        id: "global",
        siteName: d.siteName.trim(),
        mastheadText: d.mastheadText.trim(),
        tagline: d.tagline.trim(),
        siteUrl: d.siteUrl.trim().replace(/\/+$/, ""),
        titleTemplate: d.titleTemplate.trim(),
        defaultMetaTitle: d.defaultMetaTitle.trim(),
        defaultMetaDesc: d.defaultMetaDesc.trim(),
        defaultKeywords: d.defaultKeywords.trim(),
        defaultOgImageUrl: d.defaultOgImageUrl?.trim() || null,
        faviconUrl: d.faviconUrl?.trim() || null,
        googleVerification: d.googleVerification?.trim() || null,
        bingVerification: d.bingVerification?.trim() || null,
        gaMeasurementId: d.gaMeasurementId?.trim() || null,
        gtmContainerId: d.gtmContainerId?.trim() || null,
        robotsTxt: d.robotsTxt,
        orgName: d.orgName.trim(),
        orgAddress: d.orgAddress.trim(),
        orgEmail: d.orgEmail.trim(),
        orgSocialLinks: d.orgSocialLinks ?? {},
      },
    });

    revalidatePublicSite();
    return NextResponse.json({ settings });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("PUT /api/admin/settings error:", err);
    return NextResponse.json({ error: "Gagal menyimpan pengaturan SEO" }, { status: 500 });
  }
}
