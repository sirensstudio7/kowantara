import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { extractYouTubeId } from "@/lib/youtube";
import { revalidatePublicSite } from "@/lib/revalidate";

const updateVideoSchema = z.object({
  title: z.string().min(1).optional(),
  youtubeUrl: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  categoryLabel: z.string().min(1).optional(),
  duration: z.string().optional().nullable(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateVideoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const d = parsed.data;
    let nextYoutubeId: string | undefined;
    if (d.youtubeUrl !== undefined) {
      const extracted = extractYouTubeId(d.youtubeUrl);
      if (!extracted) {
        return NextResponse.json(
          { error: "Link YouTube tidak valid" },
          { status: 400 }
        );
      }
      nextYoutubeId = extracted;
    }

    if (d.isFeatured === true) {
      await prisma.video.updateMany({
        where: { isFeatured: true, id: { not: id } },
        data: { isFeatured: false },
      });
    }

    const video = await prisma.video.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title.trim() } : {}),
        ...(d.youtubeUrl !== undefined
          ? { youtubeUrl: d.youtubeUrl.trim(), youtubeId: nextYoutubeId }
          : {}),
        ...(d.description !== undefined
          ? { description: d.description?.trim() || null }
          : {}),
        ...(d.categoryLabel !== undefined
          ? { categoryLabel: d.categoryLabel.trim() || "Kowantara TV" }
          : {}),
        ...(d.duration !== undefined
          ? { duration: d.duration?.trim() || null }
          : {}),
        ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
        ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
        ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
      },
    });

    revalidatePublicSite(["/video"]);
    return NextResponse.json({ video });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Gagal memperbarui video" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    await prisma.video.delete({ where: { id } });
    revalidatePublicSite(["/video"]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Gagal menghapus video" },
      { status: 500 }
    );
  }
}
