import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

import AboutMe from "@/components/AboutMe";
import DesktopIcon from "@/components/DesktopIcon";
import Terminal from "@/components/desktop/Terminal";
import DesktopIcons from "@/components/desktop/DesktopIcons";
import DesktopWindow from "@/components/desktop/DesktopWindow";
import Panel from "@/components/desktop/Panel";
import { BOOT_HEAD_SCRIPT } from "@/lib/boot";
import Linktree from "@/components/Linktree";
import MainHeader from "@/components/MainHeader";
import { asciiArt } from "@/lib/ascii";
import { loadIcons } from "@/lib/icons";
import { imageSizeForUrl } from "@/lib/image-size";
import { IMAGE_VARIANTS } from "@/lib/post-types";
import { imageSources, plainText } from "@/lib/render";
import { getPosts } from "@/lib/posts";
import { getAbout, getSettings, getSocials } from "@/lib/site";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Content comes from the content/ volume at runtime, so never serve build-time prerenders.
export const dynamic = "force-dynamic";

// Public address of the site, used to turn relative URLs (e.g. the share image) into absolute ones.
const SITE_URL = process.env.SITE_URL || "https://kasparskoda.me";

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#2d353b", // Everforest dark background, colours the browser bar on phones
};

// Title, description and share preview (Open Graph) come from the About page, so they follow
// whatever is saved in the admin.
export async function generateMetadata(): Promise<Metadata> {
  const about = await getAbout();
  const firstParagraph = plainText(about.body.split(/\n\s*\n/)[0] ?? "");
  const description = firstParagraph.length > 160 ? `${firstParagraph.slice(0, 157)}...` : firstParagraph;
  // Uploaded photos are shared as their small webp copy (max IMAGE_VARIANTS.sm px per side).
  const image = imageSources(about.image).src.replace("?w=lg", "?w=sm");
  const original = await imageSizeForUrl(about.image);
  const scale = original && image.endsWith("?w=sm") ? Math.min(1, IMAGE_VARIANTS.sm / Math.max(original.width, original.height)) : 1;
  const size = original && { width: Math.round(original.width * scale), height: Math.round(original.height * scale) };

  return {
    metadataBase: new URL(SITE_URL),
    title: "Kaspar Skoda",
    description,
    appleWebApp: { title: "Kaspar Skoda" },
    openGraph: {
      type: "website",
      siteName: "Kaspar Skoda",
      title: "Kaspar Skoda",
      description,
      images: [{ url: image, alt: "Portrait of Kaspar Skoda", ...(size ?? {}) }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [{ logo }, about, socials, posts] = await Promise.all([getSettings(), getAbout(), getSocials(), getPosts("photography")]);
  const [logoSize, icons, logoArt, aboutImageSize] = await Promise.all([
    imageSizeForUrl(logo),
    loadIcons(socials.map((s) => s.icon)),
    asciiArt(logo),
    imageSizeForUrl(about.image),
  ]);
  // What the terminal's commands need (ls, links, whoami, neofetch).
  const terminalAbout = {
    heading: about.heading,
    location: about.location,
    availability: about.availability,
    intro: plainText(about.body.split(/\n\s*\n/)[0] ?? ""),
  };

  return (
    <html
      lang="en"
      className={`${geistMono.variable} h-full antialiased`}
      data-webtui-theme="everforest-dark-medium"
      // The head script below may add data-booted before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_HEAD_SCRIPT }} />
      </head>
      <body>
        {/* Desktop (from sm): icons on the left, panel at the bottom. Hidden on phones by CSS. */}
        <DesktopIcons />
        {/* Only visible after the window was closed (on phones; the desktop has the panel). */}
        <DesktopIcon logo={logo} title="kasparskoda.me" />
        {/* Page window. Phones: About Me and Photography. Desktop: Photography and the admin,
            titled with the page path. */}
        <DesktopWindow id="main" mobileTitle="kasparskoda.me" className="screen">
          <MainHeader logo={logo} logoSize={logoSize} />
          {children}
          {/* Phones only: the link view shown while the main window is minimized. */}
          <Linktree name="Kaspar Skoda" subtitle={about.location} image={about.image} socials={socials} icons={icons} />
        </DesktopWindow>
        {/* Desktop only: the terminal with the boot log and a small shell. */}
        <DesktopWindow id="terminal" title="root@kasparskoda.me: ~" className="terminal-window">
          <Terminal
            posts={posts.map((p) => ({ slug: p.slug, title: p.title, date: p.date }))}
            socials={socials.map((s) => ({ title: s.title, link: s.link, handle: s.handle }))}
            about={terminalAbout}
            logoArt={logoArt}
          />
        </DesktopWindow>
        {/* Desktop only: About Me as a window of its own, just the text and portrait. */}
        <DesktopWindow id="about" title="~/about-me" className="about-window">
          <AboutMe about={about} imageSize={aboutImageSize} />
        </DesktopWindow>
        {/* Desktop only: the links as a window of their own. */}
        <DesktopWindow id="links" title="links" className="links-window">
          <Linktree name="Kaspar Skoda" subtitle={about.location} image={about.image} socials={socials} icons={icons} />
        </DesktopWindow>
        <Panel />
      </body>
    </html>
  );
}
