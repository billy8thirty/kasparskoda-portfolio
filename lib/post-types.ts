export const SECTIONS = ["photography"] as const;
export const POST_TYPES = ["photo", "video", "other"] as const;
export const LAYOUTS = ["article", "bento", "gallery"] as const;

export type Section = (typeof SECTIONS)[number];
export type PostType = (typeof POST_TYPES)[number];
export type PostLayout = (typeof LAYOUTS)[number];

export const SECTION_LABELS: Record<Section, { title: string; sidebar: string }> = {
  photography: { title: "Photography", sidebar: "Select a Date" },
};

export type Post = {
  section: Section;
  slug: string;
  title: string;
  date: string;
  type: PostType;
  layout: PostLayout;
  summary: string;
  body: string;
};

export type PostMeta = Omit<Post, "body">;

// Site-wide content managed from /admin, stored in content/site/.
export type About = {
  heading: string;
  location: string;
  availability: string;
  image: string; // URL of the portrait: a bundled default or an upload in content/site/assets
  body: string;
};

export type SiteSettings = {
  logo: string; // URL of the logo in the header, same rules as About.image
};

// Bundled defaults in public/. They keep working on servers whose content volume
// was created before these existed (a volume is only seeded from the image once).
export const DEFAULT_ABOUT_IMAGE = "/aboutme.webp";
export const DEFAULT_LOGO = "/logo.svg";

// Only the bundled defaults or uploads in the site assets folder may be used as logo/portrait.
export function isSiteImage(url: string) {
  return url === DEFAULT_ABOUT_IMAGE || url === DEFAULT_LOGO || /^\/media\/site\/assets\/[^/?#]+$/.test(url);
}

export type Social = {
  id: string;
  title: string;
  icon: string;
  buttonText: string;
  link: string;
  handle: string;
};

export const SITE_SECTION = "site";
export const SITE_ASSETS = "assets";

export const VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v"];
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "avif", "svg"];

// Photos get resized webp copies (see lib/images.ts). GIFs would lose their animation, SVGs need none.
export const CONVERTIBLE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"];
export const IMAGE_VARIANTS = { sm: 1000, lg: 2000 } as const; // max width/height in px
export type ImageVariant = keyof typeof IMAGE_VARIANTS;

export function isImageVariant(value: string | null): value is ImageVariant {
  return value !== null && Object.hasOwn(IMAGE_VARIANTS, value);
}

export function isSection(value: string): value is Section {
  return (SECTIONS as readonly string[]).includes(value);
}
