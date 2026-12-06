import CopyButton from "@/components/CopyButton";
import type { InlineIcon } from "@/lib/icons";
import type { Social } from "@/lib/post-types";

// A bare address like "name@example.com" (no scheme) becomes a mailto: link.
function normalizeLink(link: string) {
  return /^[^\s@:/]+@[^\s@/]+\.[^\s@/]+$/.test(link) ? `mailto:${link}` : link;
}

function SocialIcon({ icon }: { icon?: InlineIcon }) {
  if (!icon) return null;
  return (
    <svg
      width={24}
      height={24}
      viewBox={icon.viewBox}
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      className="inline-block text-[var(--fg)]"
      dangerouslySetInnerHTML={{ __html: icon.markup }}
    />
  );
}

function TopLine({ social, icon }: { social: Social; icon?: InlineIcon }) {
  return (
    <div className="text-start flex justify-between">
      <span className="flex flex-row gap-[1ch] justify-between">
        <SocialIcon icon={icon} />
      </span>
      <span>{social.title}</span>
    </div>
  );
}

export default function SocialsBox({ social, icon }: { social: Social; icon?: InlineIcon }) {
  const href = normalizeLink(social.link);
  const box = "text-nowrap w-full min-w-0 flex flex-col gap-[1ch]";

  // Mail: not every visitor has a mail app set up for mailto: links, so the address can also be
  // copied. A button can't sit inside a link, so here only the middle line is the link.
  if (href.toLowerCase().startsWith("mailto:")) {
    const address = decodeURIComponent(href.slice("mailto:".length).split("?")[0]);
    return (
      <div box-="round" shear-="both" className={box}>
        <TopLine social={social} icon={icon} />
        <a href={href} className="px-[1ch] text-center">
          {social.buttonText}
        </a>
        <div className="flex justify-center px-[1ch] min-w-0">
          <span className="flex min-w-0">
            <span className="truncate p-0">{social.handle || address}</span>
            <CopyButton text={address} label="[copy]" />
          </span>
        </div>
      </div>
    );
  }

  // Only web links open in a new tab. Other schemes with target="_blank" leave an empty
  // tab behind or get blocked.
  const external = /^https?:\/\//i.test(href);
  return (
    <a box-="round" shear-="both" href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} className={box}>
      <TopLine social={social} icon={icon} />
      <div className="px-[1ch] text-center">{social.buttonText}</div>
      <div className="flex justify-center px-[1ch] min-w-0">
        <span className="truncate">{social.handle}</span>
      </div>
    </a>
  );
}
