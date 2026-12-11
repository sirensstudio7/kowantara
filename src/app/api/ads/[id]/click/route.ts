import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const ad = await prisma.adBanner.findUnique({
    where: { id },
    select: { id: true, targetUrl: true, isActive: true },
  });

  if (!ad || !ad.targetUrl) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Increment click count
  prisma.adBanner
    .update({
      where: { id: ad.id },
      data: { clicks: { increment: 1 } },
    })
    .catch(() => {});

  const dest =
    ad.targetUrl.startsWith("http://") || ad.targetUrl.startsWith("https://")
      ? ad.targetUrl
      : new URL(ad.targetUrl, request.url).toString();

  return NextResponse.redirect(dest, 302);
}
