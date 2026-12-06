"use client";

import { useSyncExternalStore } from "react";

// Minimal window manager for the desktop view: which windows are open or minimized, where they
// were dragged to, and their stacking order. Components read it with useWindowManager().

export type WinId = "terminal" | "main" | "about" | "links";

export type Win = {
  open: boolean;
  minimized: boolean;
  // Offset from the window's resting position (set by dragging), in px.
  x: number;
  y: number;
};

export type WmState = {
  windows: Record<WinId, Win>;
  // Back to front; the last one is focused.
  order: WinId[];
};

const closedWin: Win = { open: false, minimized: false, x: 0, y: 0 };
const openWin: Win = { open: true, minimized: false, x: 0, y: 0 };

// What the server renders (and what phones use): the page window open. About Me and the
// links are windows of their own on the desktop, closed until opened.
const serverState: WmState = {
  windows: { terminal: openWin, main: openWin, about: closedWin, links: closedWin },
  order: ["links", "about", "terminal", "main"],
};

// In the browser, on the desktop, a visit that starts at "/" boots: the terminal shows the boot
// log, then it closes and About Me opens (components/desktop/Terminal.tsx). When the boot
// already ran this session, or motion is reduced, it starts straight with About Me. Any other
// start URL opens its page window, with the terminal behind it. <html data-start-home> is set
// by the head script (lib/boot.ts); CSS uses it to hide what isn't shown until JavaScript runs.
function clientInitial(): WmState {
  const html = document.documentElement;
  const desktop = window.matchMedia("(min-width: 40rem)").matches;
  if (!desktop || !html.hasAttribute("data-start-home")) return serverState;
  const skipBoot = html.hasAttribute("data-booted") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (skipBoot) {
    return { windows: { terminal: closedWin, main: closedWin, about: openWin, links: closedWin }, order: ["links", "main", "terminal", "about"] };
  }
  return { windows: { terminal: openWin, main: closedWin, about: closedWin, links: closedWin }, order: ["links", "about", "main", "terminal"] };
}

// The current state, for code outside React (e.g. timers).
export const wmSnapshot = () => getState();

let state: WmState | null = null;
const getState = () => (state ??= clientInitial());
const listeners = new Set<() => void>();

function set(next: WmState) {
  state = next;
  listeners.forEach((l) => l());
}

function update(id: WinId, patch: Partial<Win>, focus?: boolean) {
  const s = getState();
  const windows = { ...s.windows, [id]: { ...s.windows[id], ...patch } };
  const order = focus ? [...s.order.filter((w) => w !== id), id] : s.order;
  set({ windows, order });
}

export const wm = {
  focus: (id: WinId) => {
    const s = getState();
    if (s.order.at(-1) !== id) set({ ...s, order: [...s.order.filter((w) => w !== id), id] });
  },
  // Open (or bring back) a window and focus it.
  restore: (id: WinId) => {
    if (id === "main") document.documentElement.removeAttribute("data-start-home");
    update(id, { open: true, minimized: false }, true);
  },
  minimize: (id: WinId) => {
    update(id, { minimized: true });
    // Focus moves to the topmost window that is still visible.
    const s = getState();
    const next = [...s.order].reverse().find((w) => w !== id && s.windows[w].open && !s.windows[w].minimized);
    if (next) wm.focus(next);
  },
  close: (id: WinId) => update(id, { open: false, minimized: false, x: 0, y: 0 }),
  move: (id: WinId, x: number, y: number) => update(id, { x, y }),
  // Task bar click, like Plasma: minimized -> restore, active -> minimize, otherwise focus.
  activate: (id: WinId) => {
    const s = getState();
    const w = s.windows[id];
    if (!w.open || w.minimized) wm.restore(id);
    else if (isFocused(s, id)) wm.minimize(id);
    else wm.focus(id);
  },
};

export function isFocused(s: WmState, id: WinId) {
  const visible = s.order.filter((w) => s.windows[w].open && !s.windows[w].minimized);
  return visible.at(-1) === id;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useWindowManager() {
  return useSyncExternalStore(subscribe, getState, () => serverState);
}
