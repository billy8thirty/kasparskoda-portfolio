import { connection } from "next/server";
import AboutMe from "@/components/AboutMe";
import Sidebar from "@/components/Sidebar";
import SocialsBox from "@/components/SocialsBox";
import { imageSizeForUrl } from "@/lib/image-size";
import { loadIcons } from "@/lib/icons";
import { getAbout, getSocials } from "@/lib/site";

const home = async () => {
  // Content is edited at runtime via /admin, so always read it fresh.
  await connection();
  const [about, socials] = await Promise.all([getAbout(), getSocials()]);
  // Icons are inlined on the server so they show up immediately, and the portrait's size
  // reserves its space before it loads.
  const [icons, aboutImageSize] = await Promise.all([loadIcons(socials.map((s) => s.icon)), imageSizeForUrl(about.image)]);

  return (
    <main className="flex flex-col overflow-y-auto sm:overflow-hidden">
      {/* Mobile: about first, socials below. From sm: socials | about side by side. */}
      <div className="flex flex-col sm:flex-row w-full flex-1 sm:min-h-0">
        <div className="pane-sidebar flex order-last sm:order-none">
          <Sidebar title="socials">
            {socials.map((social) => (
              <SocialsBox key={social.id} social={social} icon={icons[social.icon]} />
            ))}
          </Sidebar>
        </div>
        <div className="pane-main flex">
          <AboutMe about={about} imageSize={aboutImageSize} />
        </div>
      </div>
    </main>
  );
}

export default home;
