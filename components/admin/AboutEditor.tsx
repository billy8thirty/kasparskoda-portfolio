"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import AboutMe from "@/components/AboutMe";
import { saveAboutAction } from "@/app/admin/actions";
import {
  DEFAULT_ABOUT_IMAGE,
  DEFAULT_LOGO,
  SITE_ASSETS,
  SITE_SECTION,
  type About,
  type SiteSettings,
} from "@/lib/post-types";
import { useSaveShortcut } from "@/components/admin/useSaveShortcut";

const fileName = (url: string) => decodeURIComponent(url.split("/").pop() ?? url);

// One image slot (logo or portrait): preview, upload to content/site/assets, reset to default.
function ImageSlot({
  label,
  value,
  fallback,
  accept,
  onChange,
  onStatus,
}: {
  label: string;
  value: string;
  fallback: string;
  accept: string;
  onChange: (url: string) => void;
  onStatus: (text: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    setUploading(true);
    const form = new FormData();
    form.set("section", SITE_SECTION);
    form.set("slug", SITE_ASSETS);
    form.set("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? res.statusText);
      onChange(data.url);
      onStatus(`${label} ${data.name} hochgeladen, noch speichern`);
    } catch (err) {
      onStatus(`upload fehlgeschlagen: ${err instanceof Error ? err.message : err}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex gap-[2ch] items-start min-w-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={value} alt="" className="block w-[8ch] h-[4lh] object-contain bg-[var(--background1)] shrink-0" />
      <div className="flex flex-col min-w-0">
        <strong>{label}</strong>
        <span className="truncate text-[var(--foreground2)]">{value === fallback ? "standard" : fileName(value)}</span>
        <div className="flex gap-[2ch]">
          <button type="button" className="link-button" disabled={uploading} onClick={() => input.current?.click()}>
            {uploading ? "lädt..." : "hochladen"}
          </button>
          <button type="button" className="link-button" disabled={value === fallback} onClick={() => onChange(fallback)}>
            standard
          </button>
        </div>
        <input
          ref={input}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

export default function AboutEditor({ about: initialAbout, settings: initialSettings }: { about: About; settings: SiteSettings }) {
  const [about, setAbout] = useState(initialAbout);
  const [settings, setSettings] = useState(initialSettings);
  const [saved, setSaved] = useState({ about: initialAbout, settings: initialSettings });
  const [status, setStatus] = useState("");
  const [saving, startSaving] = useTransition();

  const dirty = JSON.stringify({ about, settings }) !== JSON.stringify(saved);
  const set = <K extends keyof About>(key: K, value: About[K]) => setAbout((a) => ({ ...a, [key]: value }));

  const save = useCallback(() => {
    startSaving(async () => {
      try {
        await saveAboutAction(about, settings);
        setSaved({ about, settings });
        setStatus(`gespeichert ${new Date().toLocaleTimeString()}`);
      } catch {
        setStatus("speichern fehlgeschlagen");
      }
    });
  }, [about, settings]);

  useSaveShortcut(save, dirty);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div box-="round" shear-="top" className="flex flex-col">
        <div className="flex justify-between">
          <span>about me</span>
          <span>{saving ? "speichert..." : dirty ? "● ungespeichert" : status || "content/site/about.md"}</span>
        </div>
        <div className="content grid grid-cols-1 md:grid-cols-3 gap-x-[2ch] gap-y-[1ch] pt-[1ch]">
          <label className="flex flex-col">
            überschrift
            <input value={about.heading} onChange={(e) => set("heading", e.target.value)} className="w-full" />
          </label>
          <label className="flex flex-col">
            location
            <input value={about.location} onChange={(e) => set("location", e.target.value)} className="w-full" />
          </label>
          <label className="flex flex-col">
            available
            <input value={about.availability} onChange={(e) => set("availability", e.target.value)} className="w-full" />
          </label>
        </div>
        <div className="content flex gap-[1ch] py-[1ch]">
          <button box-="round" type="button" onClick={save} disabled={saving || !dirty}>
            speichern (ctrl+s)
          </button>
        </div>
      </div>

      <div box-="round" shear-="top" className="flex flex-col">
        <div><span>bilder</span></div>
        <div className="content grid grid-cols-1 md:grid-cols-2 gap-x-[4ch] gap-y-[1lh] py-[1ch]">
          <ImageSlot
            label="logo"
            value={settings.logo}
            fallback={DEFAULT_LOGO}
            accept=".svg,.png,.webp,.jpg,.jpeg,image/svg+xml,image/png,image/webp,image/jpeg"
            onChange={(logo) => setSettings((s) => ({ ...s, logo }))}
            onStatus={setStatus}
          />
          <ImageSlot
            label="portrait"
            value={about.image}
            fallback={DEFAULT_ABOUT_IMAGE}
            accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
            onChange={(image) => set("image", image)}
            onStatus={setStatus}
          />
        </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        <div box-="round" shear-="top" className="flex flex-col flex-1 min-h-[16lh] md:min-h-0 md:basis-1/2">
          <div><span>markdown</span></div>
          <textarea
            value={about.body}
            onChange={(e) => set("body", e.target.value)}
            spellCheck={false}
            className="flex-1 w-full resize-none py-[1lh]"
          />
        </div>
        <div className="flex flex-1 min-h-0 md:basis-1/2">
          <AboutMe about={about} />
        </div>
      </div>
    </div>
  );
}
