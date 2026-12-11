import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth";
import { importFromWordPress } from "@/lib/wp-importer";
import { revalidatePublicSite } from "@/lib/revalidate";

const importSchema = z.object({
  sourceUrl: z.string().url().optional(),
  maxPosts: z.number().int().min(1).max(50).optional(),
  downloadMedia: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json().catch(() => ({}));
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Parameter impor tidak valid" }, { status: 400 });
    }

    const summary = await importFromWordPress(parsed.data);
    revalidatePublicSite();
    return NextResponse.json({ summary });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("POST /api/admin/import-wp error:", err);
    return NextResponse.json({ error: "Impor WordPress gagal" }, { status: 500 });
  }
}
