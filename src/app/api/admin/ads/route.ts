import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { revalidatePublicSite } from "@/lib/revalidate";

const safeUrlSchema = z
  .string()
  .optional()
  .nullable()
  .refine((v) => {
    if (!v || !v.trim()) return true;
    const t = v.trim();
    return (
      t.startsWith("/") ||
      t.startsWith("https://") ||
      t.startsWith("http://")
    );
  }, "URL harus diawali https://, http://, atau /");

const adSchema = z.object({
  name: z.string().min(1, "Nama kampanye iklan wajib diisi"),
  position: z.enum([
    "HEADER_LEADERBOARD",
    "HOME_SIDEBAR",
    "HOME_MID_BANNER",
    "ARTICLE_TOP",
    "ARTICLE_BOTTOM",
    "CATEGORY_TOP",
  ]),
  format: z.enum(["IMAGE_BANNER", "HTML_CODE"]).default("IMAGE_BANNER"),
  imageUrl: safeUrlSchema,
  targetUrl: safeUrlSchema,
  altText: z.string().optional().nullable(),
  htmlCode: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  startsAt: z.string().optional().nullable(),
  endsAt: z.string().optional().nullable(),
});

export async function GET() {
  try {
    await requireAdminSession();
    const ads = await prisma.adBanner.findMany({
      orderBy: [{ position: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ ads });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat daftar iklan" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = adSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.format === "IMAGE_BANNER" && !d.imageUrl?.trim()) {
      return NextResponse.json(
        { error: "Gambar banner wajib dipilih untuk format Gambar Banner" },
        { status: 400 }
      );
    }
    if (d.format === "HTML_CODE" && !d.htmlCode?.trim()) {
      return NextResponse.json(
        { error: "Kode HTML / AdSense wajib diisi untuk format Kode HTML" },
        { status: 400 }
      );
    }

    const ad = await prisma.adBanner.create({
      data: {
        name: d.name.trim(),
        position: d.position,
        format: d.format,
        imageUrl: d.imageUrl?.trim() || null,
        targetUrl: d.targetUrl?.trim() || null,
        altText: d.altText?.trim() || null,
        htmlCode: d.htmlCode?.trim() || null,
        isActive: d.isActive,
        sortOrder: d.sortOrder,
        startsAt: d.startsAt ? new Date(d.startsAt) : null,
        endsAt: d.endsAt ? new Date(d.endsAt) : null,
      },
    });

    revalidatePublicSite();
    return NextResponse.json({ ad }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("POST /api/admin/ads error:", err);
    return NextResponse.json({ error: "Gagal menyimpan iklan" }, { status: 500 });
  }
}
