import { stripHtmlToText } from "./reading-time";

export type SeoCheckStatus = "pass" | "warn" | "fail";

export interface SeoCheckItem {
  id: string;
  label: string;
  detail: string;
  status: SeoCheckStatus;
  weight: number;
}

export interface SeoAnalysisInput {
  title: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  excerpt?: string | null;
  slug: string;
  focusKeyword?: string | null;
  contentHtml: string;
  coverImageUrl?: string | null;
  coverAlt?: string | null;
}

export interface SeoAnalysisResult {
  score: number;
  grade: "Baik" | "Cukup" | "Perlu Perbaikan";
  checks: SeoCheckItem[];
}

export function analyzeArticleSeo(input: SeoAnalysisInput): SeoAnalysisResult {
  const effectiveTitle = (input.metaTitle || input.title || "").trim();
  const effectiveDesc = (input.metaDescription || input.excerpt || "").trim();
  const keyword = (input.focusKeyword || "").trim().toLowerCase();
  const plainText = stripHtmlToText(input.contentHtml || "");
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const firstParagraph = words.slice(0, 80).join(" ").toLowerCase();
  const hasH2 = /<h2[\s>]/i.test(input.contentHtml || "");

  const checks: SeoCheckItem[] = [];

  // 1. Meta Title length (15 pts)
  const titleLen = effectiveTitle.length;
  if (titleLen >= 45 && titleLen <= 65) {
    checks.push({
      id: "title-length",
      label: "Panjang Judul SEO",
      detail: `${titleLen} karakter (optimal 45–65 karakter).`,
      status: "pass",
      weight: 15,
    });
  } else if (titleLen >= 25 && titleLen <= 75) {
    checks.push({
      id: "title-length",
      label: "Panjang Judul SEO",
      detail: `${titleLen} karakter. Disarankan 45–65 karakter agar tidak terpotong di Google.`,
      status: "warn",
      weight: 15,
    });
  } else {
    checks.push({
      id: "title-length",
      label: "Panjang Judul SEO",
      detail:
        titleLen === 0
          ? "Judul belum diisi."
          : `${titleLen} karakter (terlalu ${titleLen < 25 ? "pendek" : "panjang"}).`,
      status: "fail",
      weight: 15,
    });
  }

  // 2. Meta Description length (15 pts)
  const descLen = effectiveDesc.length;
  if (descLen >= 120 && descLen <= 165) {
    checks.push({
      id: "desc-length",
      label: "Panjang Meta Description",
      detail: `${descLen} karakter (optimal 120–165 karakter).`,
      status: "pass",
      weight: 15,
    });
  } else if (descLen >= 70 && descLen <= 190) {
    checks.push({
      id: "desc-length",
      label: "Panjang Meta Description",
      detail: `${descLen} karakter. Idealnya 120–165 karakter untuk snippet Google.`,
      status: "warn",
      weight: 15,
    });
  } else {
    checks.push({
      id: "desc-length",
      label: "Panjang Meta Description",
      detail:
        descLen === 0
          ? "Meta description / ringkasan belum diisi."
          : `${descLen} karakter (terlalu ${descLen < 70 ? "pendek" : "panjang"}).`,
      status: "fail",
      weight: 15,
    });
  }

  // 3. Content length (15 pts)
  if (wordCount >= 300) {
    checks.push({
      id: "word-count",
      label: "Kedalaman Artikel",
      detail: `${wordCount} kata (memenuhi standar berita ≥ 300 kata).`,
      status: "pass",
      weight: 15,
    });
  } else if (wordCount >= 150) {
    checks.push({
      id: "word-count",
      label: "Kedalaman Artikel",
      detail: `${wordCount} kata. Tambahkan detail agar mencapai ≥ 300 kata.`,
      status: "warn",
      weight: 15,
    });
  } else {
    checks.push({
      id: "word-count",
      label: "Kedalaman Artikel",
      detail: `${wordCount} kata (masih terlalu singkat untuk SEO berita).`,
      status: "fail",
      weight: 15,
    });
  }

  // 4. Cover Image + Alt Text (15 pts)
  if (input.coverImageUrl && (input.coverAlt || "").trim().length >= 5) {
    checks.push({
      id: "cover-alt",
      label: "Gambar Utama & Alt Text",
      detail: "Gambar utama dan deskripsi alt text sudah lengkap.",
      status: "pass",
      weight: 15,
    });
  } else if (input.coverImageUrl) {
    checks.push({
      id: "cover-alt",
      label: "Gambar Utama & Alt Text",
      detail: "Gambar utama ada, namun alt text belum diisi untuk aksesibilitas & Google Images.",
      status: "warn",
      weight: 15,
    });
  } else {
    checks.push({
      id: "cover-alt",
      label: "Gambar Utama & Alt Text",
      detail: "Belum ada gambar utama (dibutuhkan untuk kartu berita & Google Discover).",
      status: "fail",
      weight: 15,
    });
  }

  // 5. Subheadings structure (10 pts)
  checks.push({
    id: "subheadings",
    label: "Struktur Subjudul (H2)",
    detail: hasH2
      ? "Artikel menggunakan subjudul H2 agar mudah dipindai pembaca."
      : "Tambahkan minimal satu subjudul H2 pada artikel panjang.",
    status: hasH2 ? "pass" : wordCount < 250 ? "warn" : "fail",
    weight: 10,
  });

  // 6. Focus Keyword Checks (30 pts total)
  if (!keyword) {
    checks.push({
      id: "focus-keyword",
      label: "Kata Kunci Utama (Focus Keyword)",
      detail: "Belum ditentukan. Isi kata kunci utama untuk analisis SEO mendalam.",
      status: "warn",
      weight: 30,
    });
  } else {
    const inTitle = effectiveTitle.toLowerCase().includes(keyword);
    const inSlug = (input.slug || "")
      .toLowerCase()
      .replace(/-/g, " ")
      .includes(keyword);
    const inDesc = effectiveDesc.toLowerCase().includes(keyword);
    const inLead = firstParagraph.includes(keyword);

    checks.push({
      id: "kw-title",
      label: "Kata Kunci di Judul",
      detail: inTitle
        ? `Kata kunci "${keyword}" ditemukan pada judul.`
        : `Sertakan "${keyword}" pada judul artikel/SEO.`,
      status: inTitle ? "pass" : "fail",
      weight: 10,
    });

    checks.push({
      id: "kw-slug-desc",
      label: "Kata Kunci di URL & Meta Description",
      detail:
        inSlug && inDesc
          ? "Kata kunci muncul di URL slug dan meta description."
          : inSlug || inDesc
            ? `Kata kunci baru ada di ${inSlug ? "URL slug" : "meta description"}.`
            : "Sertakan kata kunci pada URL slug dan meta description.",
      status: inSlug && inDesc ? "pass" : inSlug || inDesc ? "warn" : "fail",
      weight: 10,
    });

    checks.push({
      id: "kw-lead",
      label: "Kata Kunci di Paragraf Pembuka",
      detail: inLead
        ? "Kata kunci ditemukan di paragraf awal artikel."
        : "Usahakan menyebut kata kunci di 80 kata pertama.",
      status: inLead ? "pass" : "warn",
      weight: 10,
    });
  }

  let earned = 0;
  let total = 0;
  for (const c of checks) {
    total += c.weight;
    if (c.status === "pass") earned += c.weight;
    else if (c.status === "warn") earned += Math.round(c.weight * 0.5);
  }

  const score = total > 0 ? Math.round((earned / total) * 100) : 0;
  const grade =
    score >= 80 ? "Baik" : score >= 55 ? "Cukup" : "Perlu Perbaikan";

  return { score, grade, checks };
}
