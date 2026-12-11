import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug } from "@/lib/slug";
import { revalidatePublicSite } from "@/lib/revalidate";

const authorSchema = z.object({
  name: z.string().min(1, "Nama penulis wajib diisi"),
  slug: z.string().optional(),
  roleTitle: z.string().optional().nullable(),
  bio: z.string().optional().nullable(),
  avatarUrl: z.string().optional().nullable(),
});

export async function GET() {
  try {
    await requireAdminSession();
    const authors = await prisma.author.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { articles: true } } },
    });
    return NextResponse.json({ authors });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat penulis" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = authorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const author = await prisma.author.create({
      data: {
        name: parsed.data.name.trim(),
        slug: makeSlug(parsed.data.slug || parsed.data.name, "penulis"),
        roleTitle: parsed.data.roleTitle?.trim() || null,
        bio: parsed.data.bio?.trim() || null,
        avatarUrl: parsed.data.avatarUrl?.trim() || null,
      },
    });
    revalidatePublicSite([`/penulis/${author.slug}`]);
    return NextResponse.json({ author }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal membuat profil penulis" }, { status: 400 });
  }
}
