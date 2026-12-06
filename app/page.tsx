import Link from "next/link";
import { connection } from "next/server";
import AboutMe from "@/components/AboutMe";
import { getAbout } from "@/lib/site";

// Home page. On phones: About Me (without the portrait) and two buttons to the links and the
// photos. On the desktop "/" is the empty desktop and About Me has a window of its own
// (app/layout.tsx), so this page only shows there without JavaScript.
export default async function Home() {
  // Content is edited at runtime via /admin, so always read it fresh.
  await connection();
  const about = await getAbout();

  return (
    <main className="flex flex-col overflow-y-auto">
      <AboutMe about={about} showImage={false} />
      <nav className="home-actions" aria-label="More">
        <Link href="/links" box-="round" className="home-action">
          links
        </Link>
        <Link href="/photography" box-="round" className="home-action">
          photography
        </Link>
      </nav>
    </main>
  );
}
