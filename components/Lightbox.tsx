"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Photo = { src: string; alt: string; width?: number; height?: number };

// Opens photos inside `children` (links marked data-lightbox, see PostBody) in a modal <dialog>.
// The dialog traps focus, closes on Esc, the close button, or a click on the backdrop,
// and returns focus to the photo that opened it.
export default function Lightbox({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [index, setIndex] = useState(0);

  const photo = photos[index];
  const step = useCallback(
    (delta: number) => setIndex((i) => (photos.length ? (i + delta + photos.length) % photos.length : 0)),
    [photos.length],
  );

  // Clicks on a photo link open the dialog instead of navigating.
  const onClick = (event: React.MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-lightbox]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();

    const links = [...(container.current?.querySelectorAll<HTMLAnchorElement>("a[data-lightbox]") ?? [])];
    setPhotos(
      links.map((a) => ({
        src: a.getAttribute("href") ?? "",
        alt: a.querySelector("img")?.alt ?? "",
        width: Number(a.dataset.width) || undefined,
        height: Number(a.dataset.height) || undefined,
      })),
    );
    setIndex(Math.max(0, links.indexOf(link)));
    dialog.current?.showModal();
  };

  // Arrow keys flip through the photos while the dialog is open (Esc is handled by <dialog>).
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [step]);

  // Backdrop click for browsers without closedby="any": clicks on the ::backdrop are reported
  // on the <dialog>, so close when the pointer is outside the dialog's box.
  const onDialogClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype || event.target !== event.currentTarget) return;
    const r = event.currentTarget.getBoundingClientRect();
    const outside = event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
    if (outside) event.currentTarget.close();
  };

  return (
    <div ref={container} onClick={onClick} className="contents">
      {children}
      <dialog
        ref={dialog}
        closedby="any"
        aria-label="Photo viewer"
        className="lightbox"
        onClick={onDialogClick}
      >
        {photo && (
          <div box-="round" shear-="both" className="lightbox-frame">
            <div className="flex justify-between">
              <span>
                {index + 1}/{photos.length}
              </span>
              <span>
                <button type="button" className="link-button" onClick={() => dialog.current?.close()}>
                  <span className="on-line-label">[x close]</span>
                </button>
              </span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={photo.src} src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} className="lightbox-img" />
            <div className="flex justify-between">
              <span>
                <button type="button" className="link-button" onClick={() => step(-1)} disabled={photos.length < 2}>
                  <span className="on-line-label">{"< prev"}</span>
                </button>
              </span>
              {photo.alt && <span className="truncate">{photo.alt}</span>}
              <span>
                <button type="button" className="link-button" onClick={() => step(1)} disabled={photos.length < 2}>
                  <span className="on-line-label">{"next >"}</span>
                </button>
              </span>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
