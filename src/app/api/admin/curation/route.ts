import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { revalidatePublicSite } from "@/lib/revalidate";

const curationSchema = z.object({
  featuredHeroIds: z.array(z.string()).max(4).optional(),
  featuredHeroId: z.string().nullable().optional(),
  editorsPickIds: z.array(z.string()).max(6),
});

export async function GET() {
  try {
    await requireAdminSession();
    const published = await prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 60,
      include: {
        category: { select: { name: true } },
        coverMedia: { select: { thumbUrl: true, cardUrl: true, url: true } },
      },
    });

    const featuredHeroes = published
      .filter((a) => a.isFeaturedHero)
      .slice(0, 4);
    const editorsPicks = published
      .filter((a) => a.isEditorsPick)
      .sort((a, b) => a.editorsPickOrder - b.editorsPickOrder);

    return NextResponse.json({
      featuredHeroId: featuredHeroes[0]?.id ?? null,
      featuredHeroIds: featuredHeroes.map((a) => a.id),
      editorsPickIds: editorsPicks.map((a) => a.id),
      articles: published,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat kurasi" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = curationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const heroIds =
      parsed.data.featuredHeroIds ??
      (parsed.data.featuredHeroId ? [parsed.data.featuredHeroId] : []);
    const { editorsPickIds } = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.article.updateMany({
        where: { OR: [{ isFeaturedHero: true }, { isEditorsPick: true }] },
        data: { isFeaturedHero: false, isEditorsPick: false, editorsPickOrder: 0 },
      });

      if (heroIds.length > 0) {
        await tx.article.updateMany({
          where: { id: { in: heroIds } },
          data: { isFeaturedHero: true },
        });
      }

      for (let i = 0; i < editorsPickIds.length; i++) {
        await tx.article.update({
          where: { id: editorsPickIds[i] },
          data: { isEditorsPick: true, editorsPickOrder: i + 1 },
        });
      }
    });

    revalidatePublicSite();
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("PUT /api/admin/curation error:", err);
    return NextResponse.json({ error: "Gagal menyimpan kurasi" }, { status: 500 });
  }
}
