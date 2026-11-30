"use client";

import { useEffect, useRef, useState } from "react";

// Copies `text` to the clipboard. The status next to the button is both the visible feedback
// and a live region (role="status"), so screen readers announce it too. The button is never
// disabled while the message shows: copying again is harmless and keeps keyboard focus.
export default function CopyButton({ text, label }: { text: string; label: string }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const last = useRef("");

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let next: string;
    try {
      await navigator.clipboard.writeText(text);
      next = "copied!";
    } catch {
      // No clipboard access (insecure context or denied permission).
      next = "copy failed";
    }
    // VoiceOver skips a message identical to the previous one; a no-break space makes it differ.
    if (next === last.current) next += " ";
    last.current = next;

    clearTimeout(timer.current);
    setMessage("");
    requestAnimationFrame(() => setMessage(next));
    timer.current = setTimeout(() => setMessage(""), 2000);
  };

  return (
    <>
      <button type="button" className="link-button copy-button ml-[1ch] shrink-0" onClick={copy}>
        <span className="on-line-label">{label}</span>
      </button>
      <span role="status" className="copy-status">
        {message}
      </span>
    </>
  );
}
