import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug } from "@/lib/slug";
import { revalidatePublicSite } from "@/lib/revalidate";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  isPrimaryNav: z.boolean().optional(),
  navOrder: z.number().int().optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const d = parsed.data;
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(d.name !== undefined ? { name: d.name.trim() } : {}),
        ...(d.slug !== undefined && d.slug.trim() ? { slug: makeSlug(d.slug) } : {}),
        ...(d.description !== undefined ? { description: d.description?.trim() || null } : {}),
        ...(d.isPrimaryNav !== undefined ? { isPrimaryNav: d.isPrimaryNav } : {}),
        ...(d.navOrder !== undefined ? { navOrder: d.navOrder } : {}),
        ...(d.metaTitle !== undefined ? { metaTitle: d.metaTitle?.trim() || null } : {}),
        ...(d.metaDescription !== undefined
          ? { metaDescription: d.metaDescription?.trim() || null }
          : {}),
      },
    });

    revalidatePublicSite([`/rubrik/${category.slug}`]);
    return NextResponse.json({ category });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui rubrik" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const count = await prisma.article.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json(
        { error: `Rubrik masih memiliki ${count} artikel. Pindahkan artikel terlebih dahulu.` },
        { status: 400 }
      );
    }
    await prisma.category.delete({ where: { id } });
    revalidatePublicSite();
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus rubrik" }, { status: 500 });
  }
}
