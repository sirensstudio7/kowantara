import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { normalizeRedirectPath } from "@/lib/slug";

const updateSchema = z.object({
  fromPath: z.string().min(1).optional(),
  toPath: z.string().min(1).optional(),
  type: z.enum(["PERMANENT_301", "TEMPORARY_302"]).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const d = parsed.data;
    const redirect = await prisma.redirectRule.update({
      where: { id },
      data: {
        ...(d.fromPath !== undefined
          ? { fromPath: normalizeRedirectPath(d.fromPath) }
          : {}),
        ...(d.toPath !== undefined
          ? {
              toPath:
                d.toPath.startsWith("http://") || d.toPath.startsWith("https://")
                  ? d.toPath.trim()
                  : normalizeRedirectPath(d.toPath),
            }
          : {}),
        ...(d.type !== undefined ? { type: d.type } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      },
    });
    return NextResponse.json({ redirect });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui redirect" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    await prisma.redirectRule.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus redirect" }, { status: 500 });
  }
}
