import sharp from "sharp";
import crypto from "crypto";
import { prisma } from "./prisma";
import { getStorageAdapter } from "./storage";

export interface ProcessedUploadInput {
  buffer: Buffer;
  originalName: string;
  alt?: string;
  caption?: string;
}

export async function processAndSaveImage(input: ProcessedUploadInput) {
  const storage = getStorageAdapter();
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const id = crypto.randomBytes(8).toString("hex");
  const baseKey = `${year}/${month}/${id}`;

  const image = sharp(input.buffer, { failOn: "none" }).rotate();
  const metadata = await image.metadata();

  // Full WebP (max 1600px wide)
  const fullBuffer = await image
    .clone()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const fullMeta = await sharp(fullBuffer).metadata();

  // Card WebP (800px wide)
  const cardBuffer = await image
    .clone()
    .resize({ width: 800, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  // Square Thumbnail WebP (300x300 for Editor's Picks)
  const thumbBuffer = await image
    .clone()
    .resize({ width: 300, height: 300, fit: "cover", position: "attention" })
    .webp({ quality: 78 })
    .toBuffer();

  const fullKey = `${baseKey}.webp`;
  const cardKey = `${baseKey}-card.webp`;
  const thumbKey = `${baseKey}-thumb.webp`;

  const [url, cardUrl, thumbUrl] = await Promise.all([
    storage.upload(fullBuffer, fullKey, "image/webp"),
    storage.upload(cardBuffer, cardKey, "image/webp"),
    storage.upload(thumbBuffer, thumbKey, "image/webp"),
  ]);

  const media = await prisma.media.create({
    data: {
      filename: `${id}.webp`,
      originalName: input.originalName || `${id}.webp`,
      mimeType: "image/webp",
      sizeBytes: fullBuffer.length,
      width: fullMeta.width ?? metadata.width ?? null,
      height: fullMeta.height ?? metadata.height ?? null,
      url,
      cardUrl,
      thumbUrl,
      storageKey: baseKey,
      alt: input.alt || null,
      caption: input.caption || null,
    },
  });

  return media;
}

export async function deleteMediaById(id: string) {
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) return null;

  const storage = getStorageAdapter();
  await Promise.all([
    storage.delete(`${media.storageKey}.webp`),
    storage.delete(`${media.storageKey}-card.webp`),
    storage.delete(`${media.storageKey}-thumb.webp`),
  ]);

  await prisma.media.delete({ where: { id } });
  return media;
}
