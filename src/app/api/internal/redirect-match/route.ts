import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeRedirectPath } from "@/lib/slug";
import { isStaticDemoMode } from "@/lib/demo-fallback";

export async function GET(request: Request) {
  if (isStaticDemoMode()) {
    return NextResponse.json({ matched: false });
  }
  const { searchParams } = new URL(request.url);
  const rawPath = searchParams.get("path");
  if (!rawPath) {
    return NextResponse.json({ matched: false });
  }

  const normalized = normalizeRedirectPath(rawPath);

  try {
    const rule = await prisma.redirectRule.findFirst({
      where: {
        fromPath: normalized,
        isActive: true,
      },
      select: { id: true, toPath: true, type: true },
    });

    if (!rule) {
      return NextResponse.json({ matched: false });
    }

    // Increment hits without blocking response
    prisma.redirectRule
      .update({
        where: { id: rule.id },
        data: { hits: { increment: 1 } },
      })
      .catch(() => {});

    return NextResponse.json({
      matched: true,
      toPath: rule.toPath,
      status: rule.type === "TEMPORARY_302" ? 302 : 301,
    });
  } catch {
    return NextResponse.json({ matched: false });
  }
}
