import "server-only";
import { promises as fs } from "fs";
import { fileForUrl } from "@/lib/image-size";

// Social icons are inlined as <svg> on the server, so they render with the page instead of
// popping in after a client-side fetch. Same recolouring as components/icon.tsx: every fill
// becomes currentColor and strokes are removed, so the icon takes the text colour.

export type InlineIcon = { viewBox: string; markup: string };

const cache = new Map<string, InlineIcon | null>();

// Icons can be uploaded in the admin, so strip anything that could run code when inlined.
function sanitize(markup: string) {
  return markup
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href\s*=\s*["'])\s*javascript:[^"']*/gi, "$1#");
}

async function loadIcon(url: string): Promise<InlineIcon | null> {
  if (!url.toLowerCase().split("?")[0].endsWith(".svg")) return null;
  const file = fileForUrl(url);
  if (!file) return null;

  let key: string;
  try {
    key = `${file}|${(await fs.stat(file)).mtimeMs}`;
  } catch {
    return null;
  }
  if (cache.has(key)) return cache.get(key)!;

  let icon: InlineIcon | null = null;
  try {
    const svg = await fs.readFile(file, "utf8");
    const open = svg.match(/<svg[^>]*>/i)?.[0] ?? "";
    const viewBox = open.match(/viewBox\s*=\s*["']([^"']+)["']/i)?.[1] ?? "0 0 24 24";
    const inner = svg
      .replace(/^[\s\S]*?<svg[^>]*>/i, "")
      .replace(/<\/svg>[\s\S]*$/i, "")
      .replace(/fill="[^"]*"/g, 'fill="currentColor"')
      .replace(/stroke="[^"]*"/g, 'stroke="none"');
    icon = { viewBox, markup: sanitize(inner) };
  } catch {
    icon = null;
  }
  cache.set(key, icon);
  return icon;
}

// Loads several icons at once, keyed by their URL.
export async function loadIcons(urls: string[]): Promise<Record<string, InlineIcon>> {
  const unique = [...new Set(urls.filter(Boolean))];
  const icons = await Promise.all(unique.map(loadIcon));
  const out: Record<string, InlineIcon> = {};
  unique.forEach((url, i) => {
    if (icons[i]) out[url] = icons[i]!;
  });
  return out;
}
