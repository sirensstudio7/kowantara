import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isStaticDemoMode } from "@/lib/demo-fallback";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (!slug) {
      return NextResponse.json({ error: "Slug tidak valid" }, { status: 400 });
    }
    if (isStaticDemoMode()) {
      return NextResponse.json({ viewCount: 1, demo: true });
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`view:${ip}:${slug}`, 10, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const article = await prisma.article.findUnique({
      where: { slug },
      select: { id: true, status: true, scheduledAt: true },
    });

    if (
      !article ||
      (article.status !== "PUBLISHED" &&
        !(
          article.status === "SCHEDULED" &&
          article.scheduledAt &&
          article.scheduledAt <= new Date()
        ))
    ) {
      return NextResponse.json(
        { error: "Artikel tidak ditemukan" },
        { status: 404 }
      );
    }

    const updated = await prisma.article.update({
      where: { id: article.id },
      data: { viewCount: { increment: 1 } },
      select: { viewCount: true },
    });

    return NextResponse.json({ viewCount: updated.viewCount });
  } catch (err) {
    console.error("POST /api/articles/[slug]/view error:", err);
    return NextResponse.json(
      { error: "Gagal mencatat pembaca" },
      { status: 500 }
    );
  }
}
