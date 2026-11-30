import SocialsBox from "@/components/SocialsBox";
import type { InlineIcon } from "@/lib/icons";
import type { Social } from "@/lib/post-types";
import { imageSources } from "@/lib/render";

// Compact "link in bio" view: the links window on the desktop, and on phones the main window's
// minimized view (see components/desktop/DesktopWindow.tsx):
// round portrait, name, a short line and the social channels.
export default function Linktree({
  name,
  subtitle,
  image,
  socials,
  icons,
}: {
  name: string;
  subtitle: string;
  image: string;
  socials: Social[];
  icons: Record<string, InlineIcon>;
}) {
  const { src } = imageSources(image);
  return (
    <section className="linktree content" aria-label="Links">
      <div className="flex flex-col items-center gap-[1lh] py-[1lh]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src.replace("?w=lg", "?w=sm")} alt="" width={96} height={96} loading="lazy" className="linktree-avatar" />
        <div className="flex flex-col items-center">
          <strong>{name}</strong>
          {subtitle && <span className="p-0 text-[var(--foreground2)]">{subtitle}</span>}
        </div>
        <div className="flex flex-col gap-[1ch] w-full">
          {socials.map((social) => (
            <SocialsBox key={social.id} social={social} icon={icons[social.icon]} />
          ))}
        </div>
      </div>
    </section>
  );
}
