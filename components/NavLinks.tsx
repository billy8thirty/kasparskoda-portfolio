"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { wm } from "@/lib/wm";

// The About page is the home page. On the desktop About Me is a window of its own instead.
const LINKS = [
  { href: "/", label: "About Me" },
  { href: "/photography", label: "Photography" },
];

function isCurrent(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// Header navigation. The current page gets aria-current="page" and a "> " prefix,
// so it is marked for screen readers and not by colour alone.
export default function NavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main">
      {LINKS.map(({ href, label }) => {
        const current = isCurrent(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className="nav-link"
            aria-current={current ? "page" : undefined}
            onClick={(e) => {
              if (href === "/" && window.matchMedia("(min-width: 40rem)").matches) {
                e.preventDefault();
                wm.restore("about");
              }
            }}
          >
            {current ? `> ${label}` : label}
          </Link>
        );
      })}
    </nav>
  );
}
