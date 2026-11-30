import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { CONTENT_DIR, listMedia, parseFrontmatter, serializeFrontmatter } from "@/lib/posts";
import {
  DEFAULT_ABOUT_IMAGE,
  DEFAULT_LOGO,
  SITE_ASSETS,
  SITE_SECTION,
  isSiteImage,
  type About,
  type SiteSettings,
  type Social,
} from "@/lib/post-types";

// Site-wide content: content/site/about.md, socials.json and settings.json.
const SITE_DIR = path.join(CONTENT_DIR, SITE_SECTION);
const ABOUT_FILE = path.join(SITE_DIR, "about.md");
const SOCIALS_FILE = path.join(SITE_DIR, "socials.json");
const SETTINGS_FILE = path.join(SITE_DIR, "settings.json");

// Defaults mirror what the site shipped with before the admin existed.
const DEFAULT_ABOUT: About = {
  heading: "I'm Kaspar",
  location: "Essen, Germany",
  availability: "Available to Work",
  image: DEFAULT_ABOUT_IMAGE,
  body: [
    "Photographer from Essen, Germany, with a background in digital media design.",
    "",
    "I'm a state-certified technical design assistant for digital communication and media, trained at the Max-Born-Berufskolleg in Recklinghausen.",
    "",
    "Behind the camera I'm drawn to moments with energy: I shoot for the band **Justify** as well as cars, planes, animals and nature.",
    "",
    "When I'm not shooting, I build things: websites like this one, 3D Models in Blender, and small games in Godot.",
    "",
    "I offer photo and video services and I'm open to new projects and jobs.",
  ].join("\n"),
};

const DEFAULT_SOCIALS: Social[] = [
  { id: "instagram", title: "Instagram", icon: "/icons/instagram.svg", buttonText: "view profile", link: "https://www.instagram.com/billy8thirty/", handle: "@billy8thirty" },
  { id: "github", title: "GitHub", icon: "/icons/github.svg", buttonText: "view profile", link: "https://www.github.com/billy8thirty/", handle: "@billy8thirty" },
  { id: "mail", title: "Mail", icon: "/icons/protonmail.svg", buttonText: "Write me an e-mail!", link: "mailto:kasparskoda@proton.me", handle: "kasparskoda@proton.me" },
  { id: "linkedin", title: "LinkedIn", icon: "/icons/user-round.svg", buttonText: "view my CV", link: "https://www.linkedin.com/in/kasparskoda/", handle: "Kaspar Skoda" },
  { id: "discord", title: "Discord", icon: "/icons/discord.svg", buttonText: "send me a message", link: "https://discord.com/users/386605239320576000", handle: "discord.com" },
  { id: "signal", title: "Signal", icon: "/icons/signal.svg", buttonText: "chat on Signal", link: "https://signal.me/#eu/PpZLXaZklhxPOPCIEMKNmXV1Pb4oAdg6A6uGFf_-DcEWajd_oAdNlYLaB3aInUFj", handle: "signal.me" },
  { id: "steam", title: "Steam", icon: "/icons/steam.svg", buttonText: "view profile", link: "https://steamcommunity.com/id/billy8thirty/", handle: "billy8thirty" },
];

export async function getAbout(): Promise<About> {
  try {
    const { fields, body } = parseFrontmatter(await fs.readFile(ABOUT_FILE, "utf8"));
    return {
      heading: fields.heading ?? DEFAULT_ABOUT.heading,
      location: fields.location ?? DEFAULT_ABOUT.location,
      availability: fields.availability ?? DEFAULT_ABOUT.availability,
      image: fields.image && isSiteImage(fields.image) ? fields.image : DEFAULT_ABOUT.image,
      body,
    };
  } catch {
    return DEFAULT_ABOUT;
  }
}

export async function saveAbout(about: About) {
  await fs.mkdir(SITE_DIR, { recursive: true });
  const { body, ...fields } = about;
  await fs.writeFile(ABOUT_FILE, serializeFrontmatter(fields, body), "utf8");
}

export async function getSettings(): Promise<SiteSettings> {
  try {
    const parsed = JSON.parse(await fs.readFile(SETTINGS_FILE, "utf8"));
    return { logo: typeof parsed.logo === "string" && isSiteImage(parsed.logo) ? parsed.logo : DEFAULT_LOGO };
  } catch {
    return { logo: DEFAULT_LOGO };
  }
}

export async function saveSettings(settings: SiteSettings) {
  await fs.mkdir(SITE_DIR, { recursive: true });
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2) + "\n", "utf8");
}

export async function getSocials(): Promise<Social[]> {
  try {
    const parsed = JSON.parse(await fs.readFile(SOCIALS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : DEFAULT_SOCIALS;
  } catch {
    return DEFAULT_SOCIALS;
  }
}

export async function saveSocials(socials: Social[]) {
  await fs.mkdir(SITE_DIR, { recursive: true });
  await fs.writeFile(SOCIALS_FILE, JSON.stringify(socials, null, 2) + "\n", "utf8");
}

// Icons the socials editor can pick from: bundled ones in public/icons plus uploaded svgs.
export async function listIcons() {
  let bundled: string[] = [];
  try {
    bundled = (await fs.readdir(path.join(process.cwd(), "public", "icons")))
      .filter((f) => f.endsWith(".svg"))
      .map((f) => `/icons/${f}`);
  } catch {}
  const uploaded = (await listMedia(SITE_SECTION, SITE_ASSETS))
    .filter((f) => f.endsWith(".svg"))
    .map((f) => `/media/${SITE_SECTION}/${SITE_ASSETS}/${f}`);
  return [...bundled, ...uploaded];
}
