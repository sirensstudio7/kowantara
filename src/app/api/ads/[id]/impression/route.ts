import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`ad-imp:${ip}:${id}`, 10, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limited" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const updated = await prisma.adBanner.update({
      where: { id },
      data: { impressions: { increment: 1 } },
      select: { impressions: true },
    });

    return NextResponse.json({ impressions: updated.impressions });
  } catch {
    return NextResponse.json({ error: "Ad not found" }, { status: 404 });
  }
}
