import "server-only";
import { promises as fs } from "fs";
import path from "path";
import sharp from "sharp";
import { mediaPath } from "@/lib/posts";

export type ImageSize = { width: number; height: number };

// Pixel size of an image as displayed (EXIF rotation applied). Only the file header is read;
// results are cached per file and modification time.
const cache = new Map<string, ImageSize | null>();
const MAX_CACHE = 5000;

async function sizeOfFile(file: string): Promise<ImageSize | null> {
  let key: string;
  try {
    key = `${file}|${(await fs.stat(file)).mtimeMs}`;
  } catch {
    return null;
  }
  if (cache.has(key)) return cache.get(key)!;

  let size: ImageSize | null = null;
  try {
    const meta = await sharp(file).metadata();
    if (meta.width && meta.height) {
      // Orientations 5–8 are rotated by 90°, so width and height swap when displayed.
      const rotated = (meta.orientation ?? 1) >= 5;
      size = rotated ? { width: meta.height, height: meta.width } : { width: meta.width, height: meta.height };
    }
  } catch {
    size = null;
  }
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
  cache.set(key, size);
  return size;
}

// Maps a site URL to its file: /media/<section>/<slug>/<file> or a bundled file in public/.
export function fileForUrl(url: string): string | null {
  const clean = url.split(/[?#]/)[0];
  const media = clean.match(/^\/media\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (media) return mediaPath(media[1], media[2], decodeURIComponent(media[3]));
  if (!clean.startsWith("/") || clean.startsWith("//")) return null;
  const publicDir = path.join(process.cwd(), "public");
  const file = path.join(publicDir, decodeURIComponent(clean));
  return file.startsWith(publicDir + path.sep) ? file : null;
}

export async function imageSizeForUrl(url: string): Promise<ImageSize | null> {
  const file = fileForUrl(url);
  return file ? sizeOfFile(file) : null;
}

// Sizes for several URLs at once, keyed by URL (missing/unknown images are left out).
export async function imageSizes(urls: string[]): Promise<Record<string, ImageSize>> {
  const unique = [...new Set(urls)];
  const sizes = await Promise.all(unique.map(imageSizeForUrl));
  const out: Record<string, ImageSize> = {};
  unique.forEach((url, i) => {
    if (sizes[i]) out[url] = sizes[i]!;
  });
  return out;
}
