import { promises as fs } from "fs";
import path from "path";
import sharp from "sharp";
import { CONVERTIBLE_EXTENSIONS, IMAGE_VARIANTS, SECTIONS, SITE_ASSETS, SITE_SECTION, type ImageVariant } from "@/lib/post-types";

// Optimized copies of uploaded photos, stored next to the original:
//   content/<section>/<slug>/_sm/<file>.webp  -> grids and small screens
//   content/<section>/<slug>/_lg/<file>.webp  -> full-width / retina
// Originals stay untouched. Folders starting with "_" are never listed as media.

// Every image is processed once, so sharp's cache only holds memory and open files.
sharp.cache(false);

// turbopackIgnore: content/ is runtime data (a Docker volume), not something to bundle or trace.
const CONTENT_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "content");

const SETTINGS: Record<ImageVariant, { width: number; quality: number }> = {
  sm: { width: IMAGE_VARIANTS.sm, quality: 78 },
  lg: { width: IMAGE_VARIANTS.lg, quality: 82 },
};

export function isConvertible(fileName: string) {
  return CONVERTIBLE_EXTENSIONS.includes(path.extname(fileName).slice(1).toLowerCase());
}

export function variantPath(dir: string, fileName: string, variant: ImageVariant) {
  return path.join(dir, `_${variant}`, `${fileName}.webp`);
}

async function exists(file: string) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function hasAllVariants(dir: string, fileName: string) {
  for (const variant of Object.keys(SETTINGS) as ImageVariant[]) {
    if (!(await exists(variantPath(dir, fileName, variant)))) return false;
  }
  return true;
}

async function generateVariants(dir: string, fileName: string) {
  const src = path.join(dir, fileName);
  for (const [variant, v] of Object.entries(SETTINGS) as [ImageVariant, (typeof SETTINGS)[ImageVariant]][]) {
    const out = variantPath(dir, fileName, variant);
    if (await exists(out)) continue;
    // Not recursive: if the post folder was deleted meanwhile, don't recreate it.
    await fs.mkdir(path.dirname(out)).catch((err) => {
      if (err.code !== "EEXIST") throw err;
    });
    // Write to a temp file first so a half-written variant is never served.
    const tmp = `${out}.tmp`;
    await sharp(src, { failOn: "none" })
      .rotate() // apply EXIF orientation
      .resize({ width: v.width, height: v.width, fit: "inside", withoutEnlargement: true })
      .webp({ quality: v.quality })
      .toFile(tmp);
    await fs.rename(tmp, out);
  }
}

// ---------- Background queue ----------
// Uploads answer immediately; variants are generated afterwards, one image at a time,
// so large photos never pile up in memory. Kept on globalThis so the upload route,
// the media route and instrumentation share one queue.

type Queue = { jobs: { dir: string; fileName: string }[]; running: boolean };
const g = globalThis as typeof globalThis & { __imageQueue?: Queue };
const queue: Queue = (g.__imageQueue ??= { jobs: [], running: false });

const fmtBytes = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export function enqueueImage(dir: string, fileName: string) {
  if (!isConvertible(fileName)) return false;
  if (queue.jobs.some((j) => j.dir === dir && j.fileName === fileName)) return false;
  queue.jobs.push({ dir, fileName });
  if (!queue.running) {
    queue.running = true;
    setImmediate(runQueue);
  }
  return true;
}

async function runQueue() {
  while (queue.jobs.length > 0) {
    const { dir, fileName } = queue.jobs.shift()!;
    const src = path.join(dir, fileName);
    const name = path.relative(CONTENT_DIR, src).replace(/\\/g, "/");
    const started = Date.now();
    try {
      if (!(await exists(src))) continue; // deleted meanwhile
      const original = (await fs.stat(src)).size;
      await generateVariants(dir, fileName);
      const sm = (await fs.stat(variantPath(dir, fileName, "sm"))).size;
      const lg = (await fs.stat(variantPath(dir, fileName, "lg"))).size;
      console.log(
        `[images] ${name}: ${fmtBytes(original)} -> sm ${fmtBytes(sm)}, lg ${fmtBytes(lg)} (${Date.now() - started} ms)`,
      );
    } catch (err) {
      if (await exists(src)) console.error(`[images] failed: ${name}`, err);
    }
  }
  queue.running = false;
}

// Queues every image that is still missing a variant (e.g. uploads from before this feature).
export async function enqueueMissingImages() {
  const dirs: string[] = [path.join(CONTENT_DIR, SITE_SECTION, SITE_ASSETS)];
  for (const section of SECTIONS) {
    const sectionDir = path.join(CONTENT_DIR, section);
    const entries = await fs.readdir(sectionDir, { withFileTypes: true }).catch(() => []);
    for (const e of entries) if (e.isDirectory()) dirs.push(path.join(sectionDir, e.name));
  }

  let count = 0;
  for (const dir of dirs) {
    const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const e of entries) {
      if (e.isFile() && isConvertible(e.name) && !(await hasAllVariants(dir, e.name))) {
        if (enqueueImage(dir, e.name)) count++;
      }
    }
  }
  console.log(count ? `[images] ${count} image(s) without optimized versions, generating in background` : "[images] all images optimized");
}
