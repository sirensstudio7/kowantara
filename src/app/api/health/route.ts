import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isStaticDemoMode } from "@/lib/demo-fallback";

export const dynamic = "force-dynamic";

export async function GET() {
  if (isStaticDemoMode()) {
    return NextResponse.json({
      status: "ok",
      mode: "static-demo",
      database: "disabled",
      storage: process.env.S3_BUCKET ? "r2-s3" : "local",
    });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      mode: "postgres",
      database: "connected",
      storage: process.env.S3_BUCKET ? "r2-s3" : "local",
    });
  } catch {
    return NextResponse.json(
      {
        status: "error",
        mode: "postgres",
        database: "disconnected",
      },
      { status: 503 }
    );
  }
}
