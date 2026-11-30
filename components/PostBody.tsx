import { imageSources, parseBlocks, type Block } from "@/lib/render";
import type { PostLayout } from "@/lib/post-types";

// Same shape as lib/image-size.ts (that module is server-only; this component also renders in the admin preview).
type ImageSize = { width: number; height: number };

// Roughly how wide an image is rendered in each layout, so the browser can pick the
// smallest variant that is still sharp (also on retina screens).
// From 640px the post pane is the window minus a 34–52ch sidebar (see .pane-sidebar in globals.css).
const SIZES: Record<PostLayout, string> = {
  article: "(max-width: 640px) 100vw, 75vw",
  gallery: "(max-width: 640px) 100vw, (max-width: 1280px) 38vw, 25vw",
  bento: "(max-width: 640px) 100vw, 38vw",
};

// Repeating span pattern that gives the bento grid its uneven rhythm.
const BENTO_SPANS = [
  "sm:col-span-2 sm:row-span-2",
  "",
  "sm:row-span-2",
  "",
  "sm:col-span-2",
  "",
  "sm:col-span-2 sm:row-span-2",
  "",
];

type MediaOptions = {
  layout: PostLayout;
  // Pixel sizes by image URL (from the server); give <img> width/height so space is reserved.
  sizes?: Record<string, ImageSize>;
  // Wrap photos in a link to the large version, which <Lightbox> opens in a dialog.
  lightbox?: boolean;
};

type MediaProps = MediaOptions & {
  block: Exclude<Block, { kind: "text" }>;
  // The first image is usually visible right away: load it with high priority, never lazily.
  first?: boolean;
  fill?: boolean;
};

function Media({ block, layout, sizes, lightbox, first, fill }: MediaProps) {
  const fit = fill ? "w-full h-full object-cover" : "w-full h-auto";

  switch (block.kind) {
    case "image": {
      const sources = imageSources(block.src);
      const size = sizes?.[block.src];
      const img = (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...sources}
          sizes={SIZES[layout]}
          width={size?.width}
          height={size?.height}
          alt={block.alt}
          title={block.alt || undefined}
          loading={first ? undefined : "lazy"}
          fetchPriority={first ? "high" : undefined}
          decoding="async"
          className={`block ${fit}`}
        />
      );
      if (!lightbox) return img;
      // Without JavaScript the link simply opens the large image.
      return (
        <a
          href={sources.src}
          data-lightbox=""
          data-width={size?.width}
          data-height={size?.height}
          aria-label={block.alt ? undefined : "Open photo"}
          className={`lightbox-link block ${fill ? "w-full h-full" : ""}`}
        >
          {img}
        </a>
      );
    }
    case "video":
      return <video src={block.src} title={block.alt || undefined} controls playsInline preload="metadata" className={`block ${fit}`} />;
    case "youtube":
      return (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${block.id}`}
          title="YouTube video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className={`block w-full ${fill ? "h-full" : "aspect-video"}`}
        />
      );
  }
}

function Text({ html }: { html: string }) {
  return <div className="md reading" dangerouslySetInnerHTML={{ __html: html }} />;
}

type PostBodyProps = {
  body: string;
  section: string;
  slug: string;
  layout: PostLayout;
  sizes?: Record<string, ImageSize>;
  lightbox?: boolean;
};

export default function PostBody({ body, section, slug, layout, sizes, lightbox }: PostBodyProps) {
  const blocks = parseBlocks(body, section, slug);
  const text = blocks.filter((b) => b.kind === "text");
  const media = blocks.filter((b) => b.kind !== "text");
  const opts = { sizes, lightbox };

  if (layout === "article" || media.length === 0) {
    return (
      <div className="flex flex-col gap-[2ch] w-full">
        {blocks.map((b, i) =>
          b.kind === "text" ? (
            <Text key={i} html={b.html} />
          ) : (
            <Media key={i} block={b} layout="article" first={b === media[0]} {...opts} />
          ),
        )}
      </div>
    );
  }

  if (layout === "gallery") {
    return (
      <div className="flex flex-col gap-[2ch]">
        {text.map((b, i) => (
          <Text key={i} html={b.html} />
        ))}
        <div className="columns-1 sm:columns-2 xl:columns-3 gap-[1ch]">
          {media.map((b, i) => (
            <div key={i} className="mb-[1ch] break-inside-avoid">
              <Media block={b} layout="gallery" first={i === 0} {...opts} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // bento
  return (
    <div className="flex flex-col gap-[2ch]">
      {text.length > 0 && (
        <div className="flex flex-col gap-[1ch]">
          {text.map((b, i) => (
            <Text key={i} html={b.html} />
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-[14rem] grid-flow-dense gap-[1ch]">
        {media.map((b, i) => (
          <div
            key={i}
            className={`overflow-hidden bg-[var(--background1)] ${
              b.kind === "youtube" ? "sm:col-span-2 sm:row-span-2" : BENTO_SPANS[i % BENTO_SPANS.length]
            }`}
          >
            <Media block={b} layout="bento" first={i === 0} fill {...opts} />
          </div>
        ))}
      </div>
    </div>
  );
}
