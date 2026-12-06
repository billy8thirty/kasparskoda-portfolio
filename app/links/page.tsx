import Link from "next/link";
import { connection } from "next/server";
import Linktree from "@/components/Linktree";
import { loadIcons } from "@/lib/icons";
import { getAbout, getSocials } from "@/lib/site";

export const metadata = { title: "Links · Kaspar Skoda" };

// All social channels on one page (phones, from the home page's "links" button).
// On the desktop the links have a window of their own; visiting /links there opens that
// window instead (components/desktop/DesktopWindow.tsx).
export default async function LinksPage() {
  await connection();
  const [about, socials] = await Promise.all([getAbout(), getSocials()]);
  const icons = await loadIcons(socials.map((s) => s.icon));

  return (
    <main className="links-page flex flex-col overflow-y-auto">
      <div box-="round" shear-="top" className="flex flex-col flex-1">
        <div>
          <span>links</span>
        </div>
        <Link href="/" className="content text-[var(--foreground2)] pt-[0.5lh]">
          ← zurück
        </Link>
        <Linktree name="Kaspar Skoda" subtitle={about.location} image={about.image} socials={socials} icons={icons} />
      </div>
    </main>
  );
}
