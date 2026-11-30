"use client";

import { wm } from "@/lib/wm";

// Phones only: shown after the main window was closed (html[data-closed]); opens it again.
// On the desktop the panel and the desktop icons do that.
export default function DesktopIcon({ logo, title }: { logo: string; title: string }) {
  const reopen = () => {
    wm.restore("main");
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-window="main"] .window-close')?.focus());
  };

  return (
    <button type="button" id="desktop-icon" className="desktop-icon" onClick={reopen}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="" width={64} height={64} />
      <span className="p-0">{title}</span>
    </button>
  );
}
