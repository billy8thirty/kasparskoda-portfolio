"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Camera, FolderOpen, Link2, SquareTerminal, User } from "lucide-react";
import Calendar from "@/components/desktop/Calendar";
import { pageTitle } from "@/components/desktop/DesktopWindow";
import { isFocused, useWindowManager, wm, type WinId } from "@/lib/wm";

// Bottom panel in KDE Plasma style (desktop only, hidden on phones by CSS):
// application launcher on the left, one task entry per open window, clock on the right.

const TASKS: { id: WinId; title?: string; Icon: typeof SquareTerminal }[] = [
  { id: "terminal", title: "terminal", Icon: SquareTerminal },
  { id: "about", title: "about-me", Icon: User },
  { id: "main", Icon: FolderOpen }, // titled with the current page
  { id: "links", title: "links", Icon: Link2 },
];

// Current minute; null on the server, so server and browser time zones can't disagree.
function subscribeClock(onChange: () => void) {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
}
const readMinute = () => Math.floor(Date.now() / 60_000);
const noopSubscribe = () => () => {};

// The clock is a button that opens the month calendar above it.
function Clock() {
  const minute = useSyncExternalStore<number | null>(subscribeClock, readMinute, () => null);
  const now = minute === null ? null : new Date(minute * 60_000);
  return (
    <>
      <button type="button" className="panel-button panel-clock" popoverTarget="calendar" aria-label={now ? `Kalender, ${now.toLocaleString("de-DE", { dateStyle: "full", timeStyle: "short" })}` : "Kalender"}>
        {now && (
          <>
            <time dateTime={now.toISOString()}>{now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</time>
            <span className="panel-date">{now.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })}</span>
          </>
        )}
      </button>
      <Calendar id="calendar" />
    </>
  );
}

export default function Panel() {
  const s = useWindowManager();
  const pathname = usePathname();
  const launcher = useRef<HTMLDivElement>(null);
  const closeLauncher = () => launcher.current?.hidePopover();

  // Once the windows render from the browser's window state (after hydration), mark it on
  // <html>; CSS stops hiding windows ahead of time then (see data-start-home in globals.css).
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  useEffect(() => {
    if (hydrated) document.documentElement.setAttribute("data-wm", "");
  }, [hydrated]);

  return (
    <div className="panel">
      <button type="button" className="panel-button panel-launcher" popoverTarget="launcher" aria-label="Application launcher">
        <SquareTerminal size={16} strokeWidth={2} aria-hidden="true" />
        <span>start</span>
      </button>
      <div ref={launcher} id="launcher" popover="auto" className="launcher" aria-label="Applications">
        <nav className="flex flex-col">
          <button type="button" className="launcher-item" onClick={() => { wm.restore("about"); closeLauncher(); }}>
            <User size={14} aria-hidden="true" /> About Me
          </button>
          <Link href="/photography" className="launcher-item" onClick={() => { wm.restore("main"); closeLauncher(); }}>
            <Camera size={14} aria-hidden="true" /> Photography
          </Link>
          <button type="button" className="launcher-item" onClick={() => { wm.restore("links"); closeLauncher(); }}>
            <Link2 size={14} aria-hidden="true" /> Links
          </button>
          <button type="button" className="launcher-item" onClick={() => { wm.restore("terminal"); closeLauncher(); }}>
            <SquareTerminal size={14} aria-hidden="true" /> Terminal
          </button>
        </nav>
      </div>

      <div className="panel-tasks">
        {TASKS.filter((t) => s.windows[t.id].open).map(({ id, title = pageTitle(pathname), Icon }) => {
          const w = s.windows[id];
          const state = w.minimized ? "minimized" : isFocused(s, id) ? "active" : "open";
          return (
            <button
              key={id}
              type="button"
              className="panel-button panel-task"
              data-state={state}
              aria-pressed={state === "active"}
              onClick={() => wm.activate(id)}
              title={state === "minimized" ? `Restore ${title}` : state === "active" ? `Minimize ${title}` : `Show ${title}`}
            >
              <Icon size={14} strokeWidth={2} aria-hidden="true" />
              <span>{title}</span>
            </button>
          );
        })}
      </div>

      <Clock />
    </div>
  );
}
