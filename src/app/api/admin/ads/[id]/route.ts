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

const updateAdSchema = z.object({
  name: z.string().min(1).optional(),
  position: z
    .enum([
      "HEADER_LEADERBOARD",
      "HOME_SIDEBAR",
      "HOME_MID_BANNER",
      "ARTICLE_TOP",
      "ARTICLE_BOTTOM",
      "CATEGORY_TOP",
    ])
    .optional(),
  format: z.enum(["IMAGE_BANNER", "HTML_CODE"]).optional(),
  imageUrl: safeUrlSchema,
  targetUrl: safeUrlSchema,
  altText: z.string().optional().nullable(),
  htmlCode: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  startsAt: z.string().optional().nullable(),
  endsAt: z.string().optional().nullable(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateAdSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const d = parsed.data;
    const ad = await prisma.adBanner.update({
      where: { id },
      data: {
        ...(d.name !== undefined ? { name: d.name.trim() } : {}),
        ...(d.position !== undefined ? { position: d.position } : {}),
        ...(d.format !== undefined ? { format: d.format } : {}),
        ...(d.imageUrl !== undefined ? { imageUrl: d.imageUrl?.trim() || null } : {}),
        ...(d.targetUrl !== undefined ? { targetUrl: d.targetUrl?.trim() || null } : {}),
        ...(d.altText !== undefined ? { altText: d.altText?.trim() || null } : {}),
        ...(d.htmlCode !== undefined ? { htmlCode: d.htmlCode?.trim() || null } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
        ...(d.startsAt !== undefined
          ? { startsAt: d.startsAt ? new Date(d.startsAt) : null }
          : {}),
        ...(d.endsAt !== undefined
          ? { endsAt: d.endsAt ? new Date(d.endsAt) : null }
          : {}),
      },
    });

    revalidatePublicSite();
    return NextResponse.json({ ad });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui iklan" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    await prisma.adBanner.delete({ where: { id } });
    revalidatePublicSite();
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus iklan" }, { status: 500 });
  }
}
