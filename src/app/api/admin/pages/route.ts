import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug } from "@/lib/slug";
import { sanitizeEditorialHtml } from "@/lib/sanitize";
import { revalidatePublicSite } from "@/lib/revalidate";

const pageSchema = z.object({
  title: z.string().min(1, "Judul halaman wajib diisi"),
  slug: z.string().optional(),
  contentJson: z.any().default({ type: "doc", content: [] }),
  contentHtml: z.string().default(""),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  isPublished: z.boolean().default(true),
  showInFooter: z.boolean().default(true),
  footerOrder: z.number().int().default(10),
});

export async function GET() {
  try {
    await requireAdminSession();
    const pages = await prisma.staticPage.findMany({
      orderBy: [{ footerOrder: "asc" }, { title: "asc" }],
    });
    return NextResponse.json({ pages });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat halaman" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = pageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const slug = makeSlug(d.slug || d.title, "halaman");
    const page = await prisma.staticPage.create({
      data: {
        title: d.title.trim(),
        slug,
        contentJson: d.contentJson,
        contentHtml: sanitizeEditorialHtml(d.contentHtml),
        metaTitle: d.metaTitle?.trim() || null,
        metaDescription: d.metaDescription?.trim() || null,
        isPublished: d.isPublished,
        showInFooter: d.showInFooter,
        footerOrder: d.footerOrder,
      },
    });
    revalidatePublicSite([`/${page.slug}`]);
    return NextResponse.json({ page }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal membuat halaman" }, { status: 400 });
  }
}
