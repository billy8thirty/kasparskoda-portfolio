"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

// Sidebar | content split in % (see .pane-* in globals.css).
// On small screens only one pane fits: the list, or the opened post.
export default function PhotoShell({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const open = useSelectedLayoutSegment() !== null;

  return (
    <main className="flex flex-row">
      <div className={`pane-sidebar ${open ? "hidden sm:flex" : "flex"}`}>{sidebar}</div>
      <div className={`pane-main ${open ? "flex" : "hidden sm:flex"}`}>{children}</div>
    </main>
  );
}
