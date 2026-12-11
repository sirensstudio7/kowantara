import { NextResponse } from "next/server";
import { searchPublishedArticles } from "@/lib/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || undefined;
  const page = Number(searchParams.get("page") || "1");

  const results = await searchPublishedArticles({
    query: q,
    categorySlug: category,
    page,
    pageSize: 8,
  });

  return NextResponse.json(results);
}
