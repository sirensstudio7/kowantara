export function stripHtmlToText(html: string): string {
  return (html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function calculateReadingStats(textOrHtml: string): {
  wordCount: number;
  readingTimeMin: number;
  plainText: string;
} {
  const plainText = stripHtmlToText(textOrHtml);
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  // Average Indonesian editorial reading speed ~210 words/min
  const readingTimeMin = Math.max(1, Math.ceil(wordCount / 210));
  return { wordCount, readingTimeMin, plainText };
}

export function formatIndonesianDate(
  date: Date | string | null | undefined,
  variant: "full" | "short" | "masthead" = "short"
): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";

  if (variant === "masthead") {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  }

  if (variant === "full") {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatViewCount(count: number | null | undefined): string {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",")} jt`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, "").replace(".", ",")} rb`;
  }
  return String(n);
}
