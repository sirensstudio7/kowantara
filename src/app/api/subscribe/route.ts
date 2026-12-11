import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isStaticDemoMode } from "@/lib/demo-fallback";

const subscribeSchema = z.object({
  email: z.string().email("Masukkan alamat email yang valid"),
  name: z.string().max(100).optional(),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`subscribe:${ip}`, 10, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Silakan coba beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = subscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email tidak valid" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const name = parsed.data.name?.trim() || null;

    if (isStaticDemoMode()) {
      return NextResponse.json({
        ok: true,
        demo: true,
        message: "Terima kasih! Anda resmi berlangganan buletin Kowantara News.",
      });
    }

    await prisma.subscriber.upsert({
      where: { email },
      update: { status: "ACTIVE", ...(name ? { name } : {}) },
      create: { email, name, status: "ACTIVE" },
    });

    return NextResponse.json({
      ok: true,
      message: "Terima kasih! Anda resmi berlangganan buletin Kowantara News.",
    });
  } catch (err) {
    console.error("Subscribe error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan langganan" },
      { status: 500 }
    );
  }
}
