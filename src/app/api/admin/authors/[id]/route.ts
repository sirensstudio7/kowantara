import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug } from "@/lib/slug";
import { revalidatePublicSite } from "@/lib/revalidate";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().optional(),
  roleTitle: z.string().optional().nullable(),
  bio: z.string().optional().nullable(),
  avatarUrl: z.string().optional().nullable(),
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
    const author = await prisma.author.update({
      where: { id },
      data: {
        ...(d.name !== undefined ? { name: d.name.trim() } : {}),
        ...(d.slug !== undefined && d.slug.trim() ? { slug: makeSlug(d.slug) } : {}),
        ...(d.roleTitle !== undefined ? { roleTitle: d.roleTitle?.trim() || null } : {}),
        ...(d.bio !== undefined ? { bio: d.bio?.trim() || null } : {}),
        ...(d.avatarUrl !== undefined ? { avatarUrl: d.avatarUrl?.trim() || null } : {}),
      },
    });
    revalidatePublicSite([`/penulis/${author.slug}`]);
    return NextResponse.json({ author });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui penulis" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const count = await prisma.article.count({ where: { authorId: id } });
    if (count > 0) {
      return NextResponse.json(
        { error: `Penulis masih memiliki ${count} artikel.` },
        { status: 400 }
      );
    }
    await prisma.author.delete({ where: { id } });
    revalidatePublicSite();
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus penulis" }, { status: 500 });
  }
}
