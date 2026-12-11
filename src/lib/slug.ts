import slugify from "slugify";

export function makeSlug(input: string, fallback = "artikel"): string {
  const cleaned = slugify(input || "", {
    lower: true,
    strict: true,
    locale: "id",
    trim: true,
  });
  return cleaned || `${fallback}-${Date.now()}`;
}

export function normalizeRedirectPath(rawPath: string): string {
  let path = (rawPath || "").trim();
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  // Remove trailing slash except root
  if (path.length > 1 && path.endsWith("/")) {
    path = path.slice(0, -1);
  }
  return path.toLowerCase();
}
