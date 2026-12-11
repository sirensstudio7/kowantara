import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { extractYouTubeId } from "@/lib/youtube";
import { makeSlug } from "@/lib/slug";
import { revalidatePublicSite } from "@/lib/revalidate";

const createVideoSchema = z.object({
  title: z.string().min(1, "Judul video wajib diisi"),
  youtubeUrl: z.string().min(1, "Link YouTube wajib diisi"),
  description: z.string().optional().nullable(),
  categoryLabel: z.string().min(1).default("Kowantara TV"),
  duration: z.string().optional().nullable(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export async function GET() {
  try {
    await requireAdminSession();
    const videos = await prisma.video.findMany({
      orderBy: [
        { isFeatured: "desc" },
        { sortOrder: "asc" },
        { publishedAt: "desc" },
      ],
    });
    return NextResponse.json({ videos });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Gagal memuat daftar video" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = createVideoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const youtubeId = extractYouTubeId(d.youtubeUrl);
    if (!youtubeId) {
      return NextResponse.json(
        {
          error:
            "Link YouTube tidak valid. Gunakan format youtube.com/watch?v=..., youtu.be/..., atau youtube.com/shorts/...",
        },
        { status: 400 }
      );
    }

    const baseSlug = makeSlug(d.title, "video");
    const existing = await prisma.video.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const slug = existing
      ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
      : baseSlug;

    if (d.isFeatured) {
      await prisma.video.updateMany({
        where: { isFeatured: true },
        data: { isFeatured: false },
      });
    }

    const video = await prisma.video.create({
      data: {
        title: d.title.trim(),
        slug,
        youtubeUrl: d.youtubeUrl.trim(),
        youtubeId,
        description: d.description?.trim() || null,
        categoryLabel: d.categoryLabel.trim() || "Kowantara TV",
        duration: d.duration?.trim() || null,
        isFeatured: d.isFeatured,
        isPublished: d.isPublished,
        sortOrder: d.sortOrder,
      },
    });

    revalidatePublicSite(["/video"]);
    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("POST /api/admin/videos error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan video" },
      { status: 500 }
    );
  }
}
