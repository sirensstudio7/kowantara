import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug } from "@/lib/slug";
import { sanitizeEditorialHtml } from "@/lib/sanitize";
import { calculateReadingStats } from "@/lib/reading-time";
import { revalidatePublicSite } from "@/lib/revalidate";

const createArticleSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi"),
  slug: z.string().optional(),
  excerpt: z.string().optional().nullable(),
  contentJson: z.any(),
  contentHtml: z.string().default(""),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).default("DRAFT"),
  publishedAt: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  isFeaturedHero: z.boolean().default(false),
  isEditorsPick: z.boolean().default(false),
  editorsPickOrder: z.number().int().default(0),
  categoryId: z.string().min(1, "Rubrik wajib dipilih"),
  authorId: z.string().min(1, "Penulis wajib dipilih"),
  coverMediaId: z.string().optional().nullable(),
  coverCaption: z.string().optional().nullable(),
  tags: z.array(z.string()).default([]),
  focusKeyword: z.string().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  canonicalUrl: z.string().optional().nullable(),
  ogTitle: z.string().optional().nullable(),
  ogDescription: z.string().optional().nullable(),
  ogImageUrl: z.string().optional().nullable(),
  noIndex: z.boolean().default(false),
  noFollow: z.boolean().default(false),
});

export async function GET(request: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const status = searchParams.get("status") || "";
    const categoryId = searchParams.get("categoryId") || "";

    const articles = await prisma.article.findMany({
      where: {
        ...(status && ["DRAFT", "SCHEDULED", "PUBLISHED"].includes(status)
          ? { status: status as "DRAFT" | "SCHEDULED" | "PUBLISHED" }
          : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ updatedAt: "desc" }],
      take: 100,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true, slug: true } },
        coverMedia: { select: { id: true, url: true, thumbUrl: true, alt: true } },
      },
    });

    return NextResponse.json({ articles });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("GET /api/admin/articles error:", err);
    return NextResponse.json({ error: "Gagal memuat artikel" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = createArticleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const baseSlug = makeSlug(d.slug || d.title);
    const existingSlug = await prisma.article.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const finalSlug = existingSlug
      ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
      : baseSlug;

    const cleanHtml = sanitizeEditorialHtml(d.contentHtml);
    const stats = calculateReadingStats(cleanHtml);

    if (d.isFeaturedHero) {
      await prisma.article.updateMany({
        where: { isFeaturedHero: true },
        data: { isFeaturedHero: false },
      });
    }

    const publishedAt =
      d.status === "PUBLISHED"
        ? d.publishedAt
          ? new Date(d.publishedAt)
          : new Date()
        : d.publishedAt
          ? new Date(d.publishedAt)
          : null;

    const scheduledAt =
      d.status === "SCHEDULED" && d.scheduledAt
        ? new Date(d.scheduledAt)
        : null;

    const article = await prisma.article.create({
      data: {
        title: d.title.trim(),
        slug: finalSlug,
        excerpt: d.excerpt?.trim() || null,
        contentJson: d.contentJson ?? { type: "doc", content: [] },
        contentHtml: cleanHtml,
        contentText: stats.plainText,
        wordCount: stats.wordCount,
        readingTimeMin: stats.readingTimeMin,
        status: d.status,
        publishedAt,
        scheduledAt,
        isFeaturedHero: d.isFeaturedHero,
        isEditorsPick: d.isEditorsPick,
        editorsPickOrder: d.editorsPickOrder,
        categoryId: d.categoryId,
        authorId: d.authorId,
        coverMediaId: d.coverMediaId || null,
        coverCaption: d.coverCaption?.trim() || null,
        focusKeyword: d.focusKeyword?.trim() || null,
        metaTitle: d.metaTitle?.trim() || null,
        metaDescription: d.metaDescription?.trim() || null,
        canonicalUrl: d.canonicalUrl?.trim() || null,
        ogTitle: d.ogTitle?.trim() || null,
        ogDescription: d.ogDescription?.trim() || null,
        ogImageUrl: d.ogImageUrl?.trim() || null,
        noIndex: d.noIndex,
        noFollow: d.noFollow,
      },
    });

    // Upsert tags
    const cleanTags = d.tags
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);
    for (const tagName of cleanTags) {
      const tagSlug = makeSlug(tagName, "topik");
      const tag = await prisma.tag.upsert({
        where: { slug: tagSlug },
        update: {},
        create: { name: tagName, slug: tagSlug },
      });
      await prisma.articleTag.upsert({
        where: { articleId_tagId: { articleId: article.id, tagId: tag.id } },
        update: {},
        create: { articleId: article.id, tagId: tag.id },
      });
    }

    revalidatePublicSite([`/berita/${article.slug}`]);
    return NextResponse.json({ article }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("POST /api/admin/articles error:", err);
    return NextResponse.json({ error: "Gagal menyimpan artikel" }, { status: 500 });
  }
}
