import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { makeSlug, normalizeRedirectPath } from "@/lib/slug";
import { sanitizeEditorialHtml } from "@/lib/sanitize";
import { calculateReadingStats } from "@/lib/reading-time";
import { revalidatePublicSite } from "@/lib/revalidate";

const updateArticleSchema = z.object({
  title: z.string().min(1).optional(),
  slug: z.string().optional(),
  excerpt: z.string().optional().nullable(),
  contentJson: z.any().optional(),
  contentHtml: z.string().optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).optional(),
  publishedAt: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  isFeaturedHero: z.boolean().optional(),
  isEditorsPick: z.boolean().optional(),
  editorsPickOrder: z.number().int().optional(),
  categoryId: z.string().optional(),
  authorId: z.string().optional(),
  coverMediaId: z.string().optional().nullable(),
  coverCaption: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  focusKeyword: z.string().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  canonicalUrl: z.string().optional().nullable(),
  ogTitle: z.string().optional().nullable(),
  ogDescription: z.string().optional().nullable(),
  ogImageUrl: z.string().optional().nullable(),
  noIndex: z.boolean().optional(),
  noFollow: z.boolean().optional(),
  createRedirectOnSlugChange: z.boolean().default(true),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        category: true,
        author: true,
        coverMedia: true,
        tags: { include: { tag: true } },
      },
    });
    if (!article) {
      return NextResponse.json({ error: "Artikel tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ article });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat artikel" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Artikel tidak ditemukan" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateArticleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let nextSlug = existing.slug;
    if (d.slug && d.slug.trim() && makeSlug(d.slug) !== existing.slug) {
      const candidate = makeSlug(d.slug);
      const conflict = await prisma.article.findFirst({
        where: { slug: candidate, id: { not: id } },
        select: { id: true },
      });
      if (conflict) {
        return NextResponse.json(
          { error: "URL slug sudah dipakai artikel lain" },
          { status: 409 }
        );
      }
      nextSlug = candidate;
    }

    if (d.isFeaturedHero === true && !existing.isFeaturedHero) {
      await prisma.article.updateMany({
        where: { isFeaturedHero: true, id: { not: id } },
        data: { isFeaturedHero: false },
      });
    }

    const cleanHtml =
      d.contentHtml !== undefined
        ? sanitizeEditorialHtml(d.contentHtml)
        : undefined;
    const stats =
      cleanHtml !== undefined ? calculateReadingStats(cleanHtml) : undefined;

    const nextStatus = d.status ?? existing.status;
    let nextPublishedAt = existing.publishedAt;
    if (d.publishedAt !== undefined) {
      nextPublishedAt = d.publishedAt ? new Date(d.publishedAt) : null;
    } else if (nextStatus === "PUBLISHED" && !existing.publishedAt) {
      nextPublishedAt = new Date();
    }

    const nextScheduledAt =
      d.scheduledAt !== undefined
        ? d.scheduledAt
          ? new Date(d.scheduledAt)
          : null
        : existing.scheduledAt;

    const updated = await prisma.article.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title.trim() } : {}),
        slug: nextSlug,
        ...(d.excerpt !== undefined ? { excerpt: d.excerpt?.trim() || null } : {}),
        ...(d.contentJson !== undefined ? { contentJson: d.contentJson } : {}),
        ...(cleanHtml !== undefined
          ? {
              contentHtml: cleanHtml,
              contentText: stats!.plainText,
              wordCount: stats!.wordCount,
              readingTimeMin: stats!.readingTimeMin,
            }
          : {}),
        status: nextStatus,
        publishedAt: nextPublishedAt,
        scheduledAt: nextScheduledAt,
        ...(d.isFeaturedHero !== undefined ? { isFeaturedHero: d.isFeaturedHero } : {}),
        ...(d.isEditorsPick !== undefined ? { isEditorsPick: d.isEditorsPick } : {}),
        ...(d.editorsPickOrder !== undefined ? { editorsPickOrder: d.editorsPickOrder } : {}),
        ...(d.categoryId !== undefined ? { categoryId: d.categoryId } : {}),
        ...(d.authorId !== undefined ? { authorId: d.authorId } : {}),
        ...(d.coverMediaId !== undefined ? { coverMediaId: d.coverMediaId || null } : {}),
        ...(d.coverCaption !== undefined ? { coverCaption: d.coverCaption?.trim() || null } : {}),
        ...(d.focusKeyword !== undefined ? { focusKeyword: d.focusKeyword?.trim() || null } : {}),
        ...(d.metaTitle !== undefined ? { metaTitle: d.metaTitle?.trim() || null } : {}),
        ...(d.metaDescription !== undefined
          ? { metaDescription: d.metaDescription?.trim() || null }
          : {}),
        ...(d.canonicalUrl !== undefined ? { canonicalUrl: d.canonicalUrl?.trim() || null } : {}),
        ...(d.ogTitle !== undefined ? { ogTitle: d.ogTitle?.trim() || null } : {}),
        ...(d.ogDescription !== undefined ? { ogDescription: d.ogDescription?.trim() || null } : {}),
        ...(d.ogImageUrl !== undefined ? { ogImageUrl: d.ogImageUrl?.trim() || null } : {}),
        ...(d.noIndex !== undefined ? { noIndex: d.noIndex } : {}),
        ...(d.noFollow !== undefined ? { noFollow: d.noFollow } : {}),
      },
    });

    // Auto-create 301 redirect if published article slug changed
    if (
      d.createRedirectOnSlugChange &&
      existing.status === "PUBLISHED" &&
      nextSlug !== existing.slug
    ) {
      const fromPath = normalizeRedirectPath(`/berita/${existing.slug}`);
      const toPath = `/berita/${nextSlug}`;
      await prisma.redirectRule.upsert({
        where: { fromPath },
        update: { toPath, isActive: true, type: "PERMANENT_301" },
        create: { fromPath, toPath, isActive: true, type: "PERMANENT_301" },
      });
    }

    // Replace tags if provided
    if (d.tags !== undefined) {
      await prisma.articleTag.deleteMany({ where: { articleId: id } });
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
          where: { articleId_tagId: { articleId: id, tagId: tag.id } },
          update: {},
          create: { articleId: id, tagId: tag.id },
        });
      }
    }

    revalidatePublicSite([`/berita/${existing.slug}`, `/berita/${updated.slug}`]);
    return NextResponse.json({ article: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("PATCH /api/admin/articles/[id] error:", err);
    return NextResponse.json({ error: "Gagal memperbarui artikel" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const deleted = await prisma.article.delete({ where: { id } });
    revalidatePublicSite([`/berita/${deleted.slug}`]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus artikel" }, { status: 500 });
  }
}
