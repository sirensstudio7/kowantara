import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug } from "@/lib/slug";
import { sanitizeEditorialHtml } from "@/lib/sanitize";
import { revalidatePublicSite } from "@/lib/revalidate";

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  slug: z.string().optional(),
  contentJson: z.any().optional(),
  contentHtml: z.string().optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  isPublished: z.boolean().optional(),
  showInFooter: z.boolean().optional(),
  footerOrder: z.number().int().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const page = await prisma.staticPage.findUnique({ where: { id } });
    if (!page) {
      return NextResponse.json({ error: "Halaman tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ page });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat halaman" }, { status: 500 });
  }
}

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
    const page = await prisma.staticPage.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title.trim() } : {}),
        ...(d.slug !== undefined && d.slug.trim() ? { slug: makeSlug(d.slug) } : {}),
        ...(d.contentJson !== undefined ? { contentJson: d.contentJson } : {}),
        ...(d.contentHtml !== undefined
          ? { contentHtml: sanitizeEditorialHtml(d.contentHtml) }
          : {}),
        ...(d.metaTitle !== undefined ? { metaTitle: d.metaTitle?.trim() || null } : {}),
        ...(d.metaDescription !== undefined
          ? { metaDescription: d.metaDescription?.trim() || null }
          : {}),
        ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
        ...(d.showInFooter !== undefined ? { showInFooter: d.showInFooter } : {}),
        ...(d.footerOrder !== undefined ? { footerOrder: d.footerOrder } : {}),
      },
    });
    revalidatePublicSite([`/${page.slug}`]);
    return NextResponse.json({ page });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui halaman" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const deleted = await prisma.staticPage.delete({ where: { id } });
    revalidatePublicSite([`/${deleted.slug}`]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus halaman" }, { status: 500 });
  }
}
