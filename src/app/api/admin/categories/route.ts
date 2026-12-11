import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug } from "@/lib/slug";
import { revalidatePublicSite } from "@/lib/revalidate";

const categorySchema = z.object({
  name: z.string().min(1, "Nama rubrik wajib diisi"),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  isPrimaryNav: z.boolean().default(false),
  navOrder: z.number().int().default(100),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
});

export async function GET() {
  try {
    await requireAdminSession();
    const categories = await prisma.category.findMany({
      orderBy: [{ isPrimaryNav: "desc" }, { navOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { articles: true } } },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat rubrik" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const slug = makeSlug(parsed.data.slug || parsed.data.name, "rubrik");
    const category = await prisma.category.create({
      data: {
        name: parsed.data.name.trim(),
        slug,
        description: parsed.data.description?.trim() || null,
        isPrimaryNav: parsed.data.isPrimaryNav,
        navOrder: parsed.data.navOrder,
        metaTitle: parsed.data.metaTitle?.trim() || null,
        metaDescription: parsed.data.metaDescription?.trim() || null,
      },
    });

    revalidatePublicSite([`/rubrik/${category.slug}`]);
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Gagal membuat rubrik (slug mungkin sudah ada)" },
      { status: 400 }
    );
  }
}
