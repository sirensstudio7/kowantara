import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export interface StorageAdapter {
  upload(buffer: Buffer, key: string, contentType: string): Promise<string>;
  delete(key: string): Promise<void>;
}

class LocalStorageAdapter implements StorageAdapter {
  private baseDir = path.join(process.cwd(), "public", "uploads");

  async upload(buffer: Buffer, key: string): Promise<string> {
    const safeKey = key.replace(/^\/+/, "");
    const targetPath = path.join(this.baseDir, safeKey);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, buffer);
    return `/uploads/${safeKey}`;
  }

  async delete(key: string): Promise<void> {
    const safeKey = key.replace(/^\/+/, "");
    const targetPath = path.join(this.baseDir, safeKey);
    try {
      await unlink(targetPath);
    } catch {
      // Ignore missing files
    }
  }
}

class S3StorageAdapter implements StorageAdapter {
  private client: S3Client;
  private bucket: string;
  private publicBaseUrl: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET!;
    this.publicBaseUrl = (
      process.env.S3_PUBLIC_BASE_URL ||
      `https://${this.bucket}.s3.${process.env.S3_REGION || "ap-southeast-1"}.amazonaws.com`
    ).replace(/\/+$/, "");

    this.client = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
    });
  }

  async upload(
    buffer: Buffer,
    key: string,
    contentType: string
  ): Promise<string> {
    const safeKey = key.replace(/^\/+/, "");
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        Body: buffer,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    return `${this.publicBaseUrl}/${safeKey}`;
  }

  async delete(key: string): Promise<void> {
    const safeKey = key.replace(/^\/+/, "");
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
      })
    );
  }
}

let cachedAdapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter;
  if (
    process.env.S3_BUCKET &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY
  ) {
    cachedAdapter = new S3StorageAdapter();
  } else {
    cachedAdapter = new LocalStorageAdapter();
  }
  return cachedAdapter;
}
