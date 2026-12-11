import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { normalizeRedirectPath } from "@/lib/slug";

const redirectSchema = z.object({
  fromPath: z.string().min(1, "Path asal wajib diisi"),
  toPath: z.string().min(1, "Path tujuan wajib diisi"),
  type: z.enum(["PERMANENT_301", "TEMPORARY_302"]).default("PERMANENT_301"),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdminSession();
    const redirects = await prisma.redirectRule.findMany({
      orderBy: [{ hits: "desc" }, { createdAt: "desc" }],
      take: 200,
    });
    return NextResponse.json({ redirects });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat daftar redirect" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = redirectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const fromPath = normalizeRedirectPath(parsed.data.fromPath);
    const rawTo = parsed.data.toPath.trim();
    const toPath =
      rawTo.startsWith("http://") || rawTo.startsWith("https://")
        ? rawTo
        : normalizeRedirectPath(rawTo);

    if (fromPath === toPath) {
      return NextResponse.json(
        { error: "Path asal dan tujuan tidak boleh sama" },
        { status: 400 }
      );
    }

    const redirect = await prisma.redirectRule.create({
      data: {
        fromPath,
        toPath,
        type: parsed.data.type,
        isActive: parsed.data.isActive,
      },
    });
    return NextResponse.json({ redirect }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Gagal membuat redirect (path asal mungkin sudah terdaftar)" },
      { status: 400 }
    );
  }
}
