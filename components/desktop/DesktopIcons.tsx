"use client";

import Link from "next/link";
import { Camera, Link2, SquareTerminal, User } from "lucide-react";
import { wm } from "@/lib/wm";

// Icons on the desktop, left of the windows (wide screens only, see .desktop-icons in globals.css).
// Photography opens in the page window (bringing it back if minimized or closed); About Me,
// Links and Terminal open their own windows.
export default function DesktopIcons() {
  return (
    <nav className="desktop-icons" aria-label="Desktop">
      <button type="button" className="desktop-item" onClick={() => wm.restore("about")}>
        <User size={28} strokeWidth={1.5} aria-hidden="true" />
        <span>About Me</span>
      </button>
      <Link href="/photography" className="desktop-item" onClick={() => wm.restore("main")}>
        <Camera size={28} strokeWidth={1.5} aria-hidden="true" />
        <span>Photography</span>
      </Link>
      <button type="button" className="desktop-item" onClick={() => wm.restore("links")}>
        <Link2 size={28} strokeWidth={1.5} aria-hidden="true" />
        <span>Links</span>
      </button>
      <button type="button" className="desktop-item" onClick={() => wm.restore("terminal")}>
        <SquareTerminal size={28} strokeWidth={1.5} aria-hidden="true" />
        <span>Terminal</span>
      </button>
    </nav>
  );
}
