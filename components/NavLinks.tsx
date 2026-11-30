"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The About page is the home page.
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
          <Link key={href} href={href} className="nav-link" aria-current={current ? "page" : undefined}>
            {current ? `> ${label}` : label}
          </Link>
        );
      })}
    </nav>
  );
}
