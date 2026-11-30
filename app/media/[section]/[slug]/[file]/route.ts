import { promises as fs, createReadStream } from "fs";
import path from "path";
import { Readable } from "stream";
import { enqueueImage, isConvertible, variantPath } from "@/lib/images";
import { mediaPath } from "@/lib/posts";
import { isImageVariant } from "@/lib/post-types";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

// Upload names are unique within a post, so media can be cached for a long time
// by the browser and Cloudflare.
const LONG_CACHE = "public, max-age=2592000"; // 30 days

// Not cached anywhere. Used for 404s and for originals served while their optimized
// version is still being generated; otherwise Cloudflare would keep serving the
// 404 / the heavy original long after the variant exists.
const NO_STORE = "no-store";

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": NO_STORE } });

// Serves media straight from content/<section>/<slug>/, with range support so videos can seek.
// ?w=sm|lg returns the resized webp copy of a photo (see lib/images.ts).
export async function GET(request: Request, { params }: RouteContext<"/media/[section]/[slug]/[file]">) {
  const { section, slug, file } = await params;
  const name = decodeURIComponent(file);
  const original = mediaPath(section, slug, name);
  let type = MIME[path.extname(name).toLowerCase()];
  if (!original || !type) return notFound();

  let filePath = original;
  let cache = LONG_CACHE;

  const variant = new URL(request.url).searchParams.get("w");
  if (isImageVariant(variant) && isConvertible(name)) {
    const optimized = variantPath(path.dirname(original), name, variant);
    try {
      await fs.access(optimized);
      filePath = optimized;
      type = "image/webp";
    } catch {
      // Not generated yet: hand out the original for now and make sure it gets queued.
      enqueueImage(path.dirname(original), name);
      cache = NO_STORE;
    }
  }

  let size: number;
  try {
    size = (await fs.stat(filePath)).size;
  } catch {
    return notFound();
  }

  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": cache,
  };
  if (type === "image/svg+xml") headers["Content-Security-Policy"] = "script-src 'none'";

  const range = request.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const stream = Readable.toWeb(createReadStream(filePath, { start, end })) as ReadableStream;
    return new Response(stream, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }

  const stream = Readable.toWeb(createReadStream(filePath)) as ReadableStream;
  return new Response(stream, { headers: { ...headers, "Content-Length": String(size) } });
}
