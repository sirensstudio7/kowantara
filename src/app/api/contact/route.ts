import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isStaticDemoMode } from "@/lib/demo-fallback";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email: z.string().trim().email("Masukkan alamat email yang valid"),
  subject: z.string().trim().min(3, "Subjek minimal 3 karakter").max(160),
  message: z.string().trim().min(10, "Pesan minimal 10 karakter").max(3000),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak pesan dikirim. Coba lagi beberapa menit lagi." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data formulir tidak valid" },
        { status: 400 }
      );
    }

    if (isStaticDemoMode()) {
      return NextResponse.json(
        {
          ok: true,
          demo: true,
          id: "demo-message",
          message:
            "Terima kasih! Pesan Anda telah diterima oleh tim Redaksi Kowantara News.",
        },
        { status: 201 }
      );
    }

    const saved = await prisma.contactMessage.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
      select: { id: true },
    });

    return NextResponse.json(
      {
        ok: true,
        id: saved.id,
        message:
          "Terima kasih! Pesan Anda telah diterima oleh tim Redaksi Kowantara News.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/contact error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim pesan. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
