"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BOOT_FLAG } from "@/lib/boot";
import { isFocused, useWindowManager, wm, wmSnapshot } from "@/lib/wm";

// The terminal window's content (desktop only): the boot log, which stays, and a small fake
// shell to open pages and windows. The boot lines are animated in CSS on the first visit of a
// session (see .boot-line in globals.css) and shown at once afterwards (html[data-booted]).

export type TerminalPost = { slug: string; title: string; date: string };
export type TerminalSocial = { title: string; link: string; handle: string };
export type TerminalAbout = { heading: string; location: string; availability: string; intro: string };

const BOOT = [
  "Reached target Graphical Interface",
  "Mounted /home/kaspar",
  "Mounted /home/kaspar/photography",
  "Loaded portrait.webp",
  "Started socials.service",
  "Started about-me.service",
  "Reached target kasparskoda.me",
];

const COMMANDS: [string, string][] = [
  ["help", "show this list"],
  ["about", "open About Me"],
  ["photography", "open the photo posts"],
  ["ls", "list the photo posts"],
  ["open <post>", "open a post (tab completes)"],
  ["links", "show the social channels and open the links window"],
  ["contact", "how to reach Kaspar"],
  ["whoami", "print your user name"],
  ["neofetch", "system info, sort of"],
  ["date", "current date and time"],
  ["echo <text>", "print text"],
  ["history", "previous commands"],
  ["clear", "clear the screen (ctrl+l)"],
  ["exit", "close the terminal"],
];
const NAMES = ["help", "about", "photography", "ls", "open", "links", "socials", "contact", "whoami", "neofetch", "date", "echo", "history", "clear", "exit"];

// The browser doesn't reveal the visitor's user or profile name, so everyone is root here.
const USER = "root";
const HOST = "kasparskoda.me";
const PROMPT = `${USER}@${HOST}:~#`;

// Used when the logo can't be turned into ASCII art.
const FALLBACK_ART = " _  __ ___ \n| |/ // __|\n| ' < \\__ \\\n|_|\\_\\|___/";

const isExternal = (link: string) => /^https?:\/\//i.test(link);
const ext = (link: string) => (isExternal(link) ? { target: "_blank", rel: "noreferrer" } : {});

let nextId = 0;
type Entry = { id: number; node: ReactNode };

export default function Terminal({
  posts,
  socials,
  about,
  logoArt,
}: {
  posts: TerminalPost[];
  socials: TerminalSocial[];
  about: TerminalAbout;
  // The site logo as ASCII art (lib/ascii.ts), for neofetch.
  logoArt: string | null;
}) {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyPos, setHistoryPos] = useState<number | null>(null);
  const [cleared, setCleared] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);

  const print = (...nodes: ReactNode[]) => setEntries((e) => [...e, ...nodes.map((node) => ({ id: nextId++, node }))]);

  // Remember that the boot ran once the prompt has appeared, or when it is skipped.
  // A visit that starts at "/" (the desktop) then hands over to About Me: the terminal closes
  // and the About window opens, after a short pause so the welcome line can be read
  // (right away when skipped). If the visitor already opened another window meanwhile,
  // nothing is switched.
  useEffect(() => {
    const html = document.documentElement;
    const desktop = window.matchMedia("(min-width: 40rem)").matches;
    const bootsAtHome = desktop && html.hasAttribute("data-start-home") && wmSnapshot().windows.terminal.open;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const handOver = () => {
      const { windows } = wmSnapshot();
      const busy = windows.main.open || windows.about.open || windows.links.open;
      if (busy || !windows.terminal.open) return;
      wm.restore("about");
      wm.close("terminal");
    };

    const done = (pause: number) => {
      if (html.hasAttribute("data-booted")) return;
      html.setAttribute("data-booted", "");
      try {
        sessionStorage.setItem(BOOT_FLAG, "1");
      } catch {}
      if (bootsAtHome) {
        timer = setTimeout(handOver, pause);
      } else if (document.activeElement === document.body) {
        // Start typing right away unless the visitor is already busy elsewhere.
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    const skip = () => done(150);
    const prompt = promptRef.current;
    const onEnd = (e: AnimationEvent) => {
      if (e.animationName === "boot-line") done(1000);
    };
    prompt?.addEventListener("animationend", onEnd);
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    return () => {
      prompt?.removeEventListener("animationend", onEnd);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      clearTimeout(timer);
    };
  }, []);

  // When the terminal comes to the front (task bar, desktop icon, a click), type right away.
  const s = useWindowManager();
  const focused = isFocused(s, "terminal");
  useEffect(() => {
    if (focused && document.documentElement.hasAttribute("data-booted")) inputRef.current?.focus({ preventScroll: true });
  }, [focused]);

  // Keep the newest output in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [entries]);

  const openPage = (path: string) => {
    router.push(path);
    wm.restore("main");
  };

  const run = (raw: string) => {
    const line = raw.trim();
    print(
      <p>
        <span className="term-prompt">{PROMPT}</span> {line}
      </p>,
    );
    if (!line) return;
    setHistory((h) => [...h, line]);
    const [cmd, ...args] = line.split(/\s+/);
    const arg = args.join(" ");

    switch (cmd.toLowerCase()) {
      case "help":
        print(
          <div className="term-table">
            {COMMANDS.map(([name, desc]) => (
              <p key={name}>
                <span className="term-cmd">{name.padEnd(14, " ")}</span>
                <span className="term-dim">{desc}</span>
              </p>
            ))}
          </div>,
        );
        break;
      case "about":
        print(<p className="term-dim">opening ~/about-me …</p>);
        wm.restore("about");
        break;
      case "photography":
      case "photos":
        print(<p className="term-dim">opening ~/photography …</p>);
        openPage("/photography");
        break;
      case "ls": {
        if (posts.length === 0) {
          print(<p className="term-dim">~/photography is empty</p>);
          break;
        }
        print(
          <div>
            {posts.map((p) => (
              <p key={p.slug}>
                <span className="term-dim">{p.date}</span>{" "}
                <button type="button" className="term-link" onClick={() => openPage(`/photography/${p.slug}`)}>
                  {p.slug}
                </button>{" "}
                <span className="term-dim">{p.title}</span>
              </p>
            ))}
            <p className="term-dim">open one with: open &lt;post&gt;</p>
          </div>,
        );
        break;
      }
      case "open":
      case "cd": {
        const target = arg.replace(/^~?\/?(photography\/)?/, "").replace(/\/$/, "");
        if (!target) {
          print(<p className="term-dim">usage: open &lt;post&gt; · see ls</p>);
        } else if (["about", "about-me"].includes(target)) {
          wm.restore("about");
        } else if (["photography", "photos"].includes(target)) {
          openPage("/photography");
        } else if (["links", "socials"].includes(target)) {
          wm.restore("links");
        } else if (posts.some((p) => p.slug === target)) {
          print(<p className="term-dim">opening ~/photography/{target} …</p>);
          openPage(`/photography/${target}`);
        } else {
          print(<p className="term-err">open: {target}: no such post · see ls</p>);
        }
        break;
      }
      case "links":
      case "socials":
        print(
          <div>
            {socials.map((s) => (
              <p key={s.title}>
                <span className="term-cmd">{s.title.padEnd(10, " ")}</span>
                <a href={s.link} className="term-link" {...ext(s.link)}>
                  {s.handle || s.link}
                </a>
              </p>
            ))}
          </div>,
        );
        wm.restore("links");
        // Keep typing in the terminal.
        requestAnimationFrame(() => {
          wm.focus("terminal");
          inputRef.current?.focus({ preventScroll: true });
        });
        break;
      case "contact":
      case "mail": {
        const mail = socials.find((s) => s.link.toLowerCase().startsWith("mailto:"));
        print(
          mail ? (
            <p>
              write to{" "}
              <a href={mail.link} className="term-link">
                {mail.link.slice("mailto:".length)}
              </a>{" "}
              <span className="term-dim">· or see links</span>
            </p>
          ) : (
            <p className="term-dim">see links</p>
          ),
        );
        break;
      }
      case "whoami":
        print(
          <p>{USER}</p>,
          <p className="term-dim">
            the place belongs to Kaspar though · type <span className="term-cmd">about</span>
          </p>,
        );
        break;
      case "neofetch":
        print(
          <div className="term-neofetch">
            <pre className="term-logo" aria-hidden="true">{logoArt ?? FALLBACK_ART}</pre>
            <div>
              <p>
                <span className="term-cmd">{USER}</span>@<span className="term-cmd">{HOST}</span>
              </p>
              <p className="term-dim">────────────────────</p>
              <p>
                <span className="term-cmd">location</span> {about.location}
              </p>
              <p>
                <span className="term-cmd">status</span>&nbsp;&nbsp; {about.availability}
              </p>
              <p>
                <span className="term-cmd">posts</span>&nbsp;&nbsp;&nbsp; {posts.length}
              </p>
              <p>
                <span className="term-cmd">links</span>&nbsp;&nbsp;&nbsp; {socials.length}
              </p>
              <p>
                <span className="term-cmd">theme</span>&nbsp;&nbsp;&nbsp; everforest dark
              </p>
              <p>
                <span className="term-cmd">font</span>&nbsp;&nbsp;&nbsp;&nbsp; Geist Mono
              </p>
            </div>
          </div>,
        );
        break;
      case "date":
        print(<p>{new Date().toLocaleString("de-DE", { dateStyle: "full", timeStyle: "short" })}</p>);
        break;
      case "echo":
        print(<p>{arg}</p>);
        break;
      case "history":
        print(
          <div>
            {[...history, line].map((h, i) => (
              <p key={i}>
                <span className="term-dim">{String(i + 1).padStart(3, " ")}</span> {h}
              </p>
            ))}
          </div>,
        );
        break;
      case "clear":
        setEntries([]);
        setCleared(true);
        break;
      case "exit":
        wm.close("terminal");
        break;
      case "sudo":
        // Hidden way into the admin dashboard; the dashboard still asks for the admin password.
        if (args[0]?.toLowerCase() === "admin") {
          print(<p className="term-dim">opening the admin dashboard … (password required)</p>);
          openPage("/admin");
        } else {
          print(<p className="term-dim">you are already root.</p>);
        }
        break;
      default:
        print(
          <p className="term-err">
            {cmd}: command not found <span className="term-dim">· type help</span>
          </p>,
        );
    }
  };

  const complete = () => {
    const [cmd, ...rest] = input.split(" ");
    if (rest.length === 0) {
      const matches = NAMES.filter((n) => n.startsWith(cmd));
      if (matches.length === 1) setInput(`${matches[0]} `);
      else if (matches.length > 1) print(<p className="term-dim">{matches.join("  ")}</p>);
      return;
    }
    if (["open", "cd"].includes(cmd)) {
      const partial = rest.join(" ");
      const matches = posts.map((p) => p.slug).filter((s) => s.startsWith(partial));
      if (matches.length === 1) setInput(`${cmd} ${matches[0]}`);
      else if (matches.length > 1) print(<p className="term-dim">{matches.join("  ")}</p>);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      run(input);
      setInput("");
      setHistoryPos(null);
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (history.length === 0) return;
      e.preventDefault();
      const pos = e.key === "ArrowUp" ? Math.max(0, (historyPos ?? history.length) - 1) : (historyPos ?? history.length) + 1;
      if (pos >= history.length) {
        setHistoryPos(null);
        setInput("");
      } else {
        setHistoryPos(pos);
        setInput(history[pos]);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
      setCleared(true);
    } else if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) {
      e.preventDefault();
      print(
        <p>
          <span className="term-prompt">{PROMPT}</span> {input}^C
        </p>,
      );
      setInput("");
    }
  };

  return (
    // A click anywhere in the terminal (except on links or selected text) puts the cursor in the prompt.
    <div
      ref={scrollRef}
      className="terminal content"
      onClick={(e) => {
        if (!(e.target as Element).closest("a, button") && !window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
      }}
    >
      {!cleared && (
        <div className="boot" aria-label="Boot log">
          <p className="boot-line" style={{ "--i": 0 } as React.CSSProperties}>
            <strong>kasparskoda.me</strong> <span className="term-dim">· portfolio</span>
          </p>
          <p className="boot-line" style={{ "--i": 1 } as React.CSSProperties}>
            &nbsp;
          </p>
          {BOOT.map((line, i) => (
            <p key={line} className="boot-line" style={{ "--i": i + 2 } as React.CSSProperties}>
              [&nbsp;&nbsp;<span className="term-ok">OK</span>&nbsp;&nbsp;] {line}
            </p>
          ))}
          <p className="boot-line" style={{ "--i": BOOT.length + 2 } as React.CSSProperties}>
            &nbsp;
          </p>
          <p className="boot-line" style={{ "--i": BOOT.length + 3 } as React.CSSProperties}>
            Welcome! Type <span className="term-cmd">help</span> to see what you can do, or open something from the desktop.
          </p>
        </div>
      )}

      <div role="log" aria-live="polite" className="term-output">
        {entries.map((e) => (
          <div key={e.id}>{e.node}</div>
        ))}
      </div>

      <div ref={promptRef} className="term-input-row boot-line" style={{ "--i": BOOT.length + 4 } as React.CSSProperties}>
        <label htmlFor="term-input" className="term-prompt">
          {PROMPT}
        </label>
        <input
          ref={inputRef}
          id="term-input"
          className="term-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setHistoryPos(null);
          }}
          onKeyDown={onKeyDown}
          aria-label="Terminal command"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
