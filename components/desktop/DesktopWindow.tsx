"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, FolderOpen, Link2, SquareTerminal, User, X } from "lucide-react";
import { isFocused, useWindowManager, wm, type WinId } from "@/lib/wm";

// A window with a KDE Plasma (Breeze) style title bar: icon, title, minimize / maximize / close.
// Desktop (from sm): windows can be dragged by the title bar (double-click resets the position),
// a click brings a window to the front, minimize sends it to the panel's task bar.
// Phones: the main window fills the screen and minimize shows the link view inside it
// (html[data-minimized], components/Linktree.tsx); the links window doesn't exist there.

const isDesktop = () => window.matchMedia("(min-width: 40rem)").matches;

const ICONS: Record<WinId, typeof SquareTerminal> = { terminal: SquareTerminal, main: FolderOpen, about: User, links: Link2 };

// The page window is titled with the current page as a path, like a file manager or shell.
export function pageTitle(pathname: string) {
  return pathname === "/" ? "~/about-me" : `~${pathname.replace(/\/$/, "")}`;
}

export default function DesktopWindow({
  id,
  title,
  mobileTitle,
  className = "",
  children,
}: {
  id: WinId;
  // Defaults to the current page path for the page window.
  title?: string;
  // Title on phones, if different (CSS picks one).
  mobileTitle?: string;
  className?: string;
  children: ReactNode;
}) {
  const s = useWindowManager();
  const pathname = usePathname();
  const win = s.windows[id];
  const focused = isFocused(s, id);
  const z = s.order.indexOf(id) + 1;
  const Icon = ICONS[id];
  title ??= pageTitle(pathname);

  // Phone-only link view of the main window.
  const [linkView, setLinkView] = useState(false);
  useEffect(() => {
    if (id === "main") document.documentElement.toggleAttribute("data-minimized", linkView);
  }, [id, linkView]);
  // The closed main window also hides on phones and shows the reopen icon (DesktopIcon).
  useEffect(() => {
    if (id === "main") document.documentElement.toggleAttribute("data-closed", !win.open);
  }, [id, win.open]);
  // On the desktop "/" is the empty desktop: About Me has its own window there, so the page
  // window (which would show About Me plus the socials) closes when it lands on "/",
  // e.g. through the browser's back button.
  useEffect(() => {
    if (id === "main" && pathname === "/" && isDesktop()) wm.close("main");
  }, [id, pathname]);

  const minimize = () => {
    if (isDesktop()) wm.minimize(id);
    else setLinkView((v) => !v);
  };

  // Maximize: on phones it brings the main window back from the link view. On the desktop the
  // floating window already is the full view, so it is greyed out.
  const canMaximize = id === "main" && linkView;

  // Closing the "home" window (the terminal on the desktop, the page window on phones) goes
  // back to the site the visitor came from, as if the tab was closed. Without an external
  // referrer, or for any other window, the window just goes away (reopen from the desktop).
  const close = () => {
    if (id === "terminal" || (id === "main" && !isDesktop())) {
      const referrer = document.referrer;
      if (referrer && new URL(referrer).origin !== location.origin) {
        location.href = referrer;
        return;
      }
    }
    wm.close(id);
    document.getElementById("desktop-icon")?.focus();
  };

  // Dragging by the title bar (desktop only). The window keeps at least part of its title
  // bar on screen so it can always be grabbed again.
  const drag = useRef<{ px: number; py: number; x: number; y: number; rect: DOMRect } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDesktop() || e.button !== 0 || (e.target as Element).closest("button")) return;
    const el = e.currentTarget.closest<HTMLElement>("[data-window]");
    if (!el) return;
    drag.current = { px: e.clientX, py: e.clientY, x: win.x, y: win.y, rect: el.getBoundingClientRect() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const panel = document.querySelector(".panel")?.getBoundingClientRect().height ?? 0;
    const keep = 120; // px of the title bar that stay visible horizontally
    const dx = Math.min(Math.max(e.clientX - d.px, keep - d.rect.right), window.innerWidth - keep - d.rect.left);
    const dy = Math.min(Math.max(e.clientY - d.py, -d.rect.top), window.innerHeight - panel - 40 - d.rect.top);
    wm.move(id, d.x + dx, d.y + dy);
  };
  const endDrag = () => {
    drag.current = null;
  };

  const onDoubleClick = () => {
    if (isDesktop()) wm.move(id, 0, 0);
    else setLinkView(false);
  };

  return (
    <div
      box-="double"
      shear-="top"
      className={`${className} desktop-window`}
      data-window={id}
      data-open={win.open}
      data-minimized={win.minimized}
      data-focused={focused}
      style={{ translate: `${win.x}px ${win.y}px`, zIndex: z }}
      onPointerDownCapture={() => wm.focus(id)}
    >
      <div
        className="window-bar grid grid-cols-[1fr_auto_1fr] items-center"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={onDoubleClick}
      >
        <span className="justify-self-start window-icon" aria-hidden="true">
          <Icon size={14} strokeWidth={2} />
        </span>
        <span className="select-none">
          {mobileTitle ? (
            <>
              <span className="title-desktop">{title}</span>
              <span className="title-mobile">{mobileTitle}</span>
            </>
          ) : (
            title
          )}
        </span>
        <span className="justify-self-end flex items-center gap-[1ch] window-buttons" onDoubleClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="link-button window-button"
            onClick={minimize}
            aria-pressed={id === "main" ? linkView : undefined}
            aria-label={`Minimize ${title}`}
            title="Minimize"
          >
            <ChevronDown size={14} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            className="link-button window-button"
            onClick={() => setLinkView(false)}
            disabled={!canMaximize}
            aria-label={`Maximize ${title}`}
            title="Maximize"
          >
            <ChevronUp size={14} strokeWidth={2.5} />
          </button>
          <button type="button" className="link-button window-button window-close" onClick={close} aria-label={`Close ${title}`} title="Close">
            <X size={12} strokeWidth={3} />
          </button>
        </span>
      </div>
      {children}
    </div>
  );
}
