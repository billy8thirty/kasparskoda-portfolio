import "server-only";
import { promises as fs } from "fs";
import sharp from "sharp";
import { fileForUrl } from "@/lib/image-size";

// ASCII art of an image (the logo, for the terminal's neofetch). Characters are about twice as
// tall as wide, so the image is sampled at half the vertical resolution. Logos with transparency
// are drawn from their alpha channel; fully opaque images from their brightness.

const RAMP = " .:-=+*#%@";
const cache = new Map<string, string | null>();

export async function asciiArt(url: string, cols = 36): Promise<string | null> {
  const file = fileForUrl(url);
  if (!file) return null;
  let key: string;
  try {
    key = `${file}|${(await fs.stat(file)).mtimeMs}|${cols}`;
  } catch {
    return null;
  }
  if (cache.has(key)) return cache.get(key)!;

  let art: string | null = null;
  try {
    // A character cell is about 2.1x as tall as wide, so squash the image vertically by that
    // much: a square logo becomes cols x cols/2.1 characters and looks square on screen.
    const meta = await sharp(file, { density: 300 }).metadata();
    const aspect = meta.width && meta.height ? meta.height / meta.width : 1;
    const rows = Math.max(1, Math.round((cols * aspect) / 2.1));
    const img = sharp(file, { density: 300 }).resize(cols, rows, { fit: "fill" });
    const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const px = info.width * info.height;
    let minA = 255;
    for (let i = 0; i < px; i++) minA = Math.min(minA, data[i * 4 + 3]);
    const useAlpha = minA < 200; // has transparent areas

    const lines: string[] = [];
    for (let y = 0; y < info.height; y++) {
      let line = "";
      for (let x = 0; x < info.width; x++) {
        const i = (y * info.width + x) * 4;
        const v = useAlpha ? data[i + 3] / 255 : (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
        line += RAMP[Math.min(RAMP.length - 1, Math.round(v * (RAMP.length - 1)))];
      }
      lines.push(line.replace(/\s+$/, ""));
    }
    // Drop empty rows at the top and bottom.
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines.at(-1)!.trim()) lines.pop();
    art = lines.join("\n");
  } catch {
    art = null;
  }
  cache.set(key, art);
  return art;
}
