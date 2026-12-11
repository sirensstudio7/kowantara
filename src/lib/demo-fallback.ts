import snapshotData from "@/data/demo-snapshot.json";

export function isStaticDemoMode(): boolean {
  return (
    process.env.DEMO_STATIC_MODE === "true" ||
    !process.env.DATABASE_URL ||
    process.env.DATABASE_URL.trim() === ""
  );
}

type RawSnapshot = typeof snapshotData;

function toDate(val: string | Date | null | undefined): Date {
  if (!val) return new Date();
  return val instanceof Date ? val : new Date(val);
}

export interface DemoTag {
  id: string;
  name: string;
  slug: string;
}

export function getDemoSnapshot() {
  const s = snapshotData as RawSnapshot;
  const articles = s.articles.map((a) => ({
    ...a,
    tags: (a.tags as unknown as Array<{ tag: DemoTag }>) || [],
    publishedAt: a.publishedAt ? toDate(a.publishedAt) : null,
    scheduledAt: a.scheduledAt ? toDate(a.scheduledAt) : null,
    createdAt: toDate(a.createdAt),
    updatedAt: toDate(a.updatedAt),
    category: {
      ...a.category,
      createdAt: toDate(a.category.createdAt),
      updatedAt: toDate(a.category.updatedAt),
    },
    author: {
      ...a.author,
      createdAt: toDate(a.author.createdAt),
      updatedAt: toDate(a.author.updatedAt),
    },
    coverMedia: a.coverMedia
      ? {
          ...a.coverMedia,
          createdAt: toDate(a.coverMedia.createdAt),
        }
      : null,
  }));

  const categories = s.categories.map((c) => ({
    ...c,
    createdAt: toDate(c.createdAt),
    updatedAt: toDate(c.updatedAt),
  }));

  const authors = s.authors.map((a) => ({
    ...a,
    createdAt: toDate(a.createdAt),
    updatedAt: toDate(a.updatedAt),
  }));

  const staticPages = s.staticPages.map((p) => ({
    ...p,
    createdAt: toDate(p.createdAt),
    updatedAt: toDate(p.updatedAt),
  }));

  const videos = (s.videos || []).map((v: Record<string, unknown>) => ({
    id: String(v.id),
    title: String(v.title),
    slug: String(v.slug),
    youtubeUrl: String(v.youtubeUrl),
    youtubeId: String(v.youtubeId),
    description: v.description ? String(v.description) : null,
    categoryLabel: String(v.categoryLabel || "Kowantara TV"),
    duration: v.duration ? String(v.duration) : null,
    isFeatured: Boolean(v.isFeatured),
    isPublished: Boolean(v.isPublished),
    sortOrder: Number(v.sortOrder || 0),
    publishedAt: toDate(v.publishedAt as string),
    createdAt: toDate(v.createdAt as string),
    updatedAt: toDate(v.updatedAt as string),
  }));

  return {
    settings: s.settings,
    categories,
    authors,
    tags: (s.tags as unknown as DemoTag[]) || [],
    articles,
    staticPages,
    videos,
  };
}
