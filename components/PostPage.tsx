import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Lightbox from "@/components/Lightbox";
import PostBody from "@/components/PostBody";
import { imageSizes } from "@/lib/image-size";
import { getPost } from "@/lib/posts";
import { imageSources, parseBlocks, plainText } from "@/lib/render";
import type { Section } from "@/lib/post-types";

function imageUrls(body: string, section: Section, slug: string) {
  return parseBlocks(body, section, slug).flatMap((b) => (b.kind === "image" ? [b.src] : []));
}

export async function postMetadata(section: Section, slug: string) {
  const post = await getPost(section, slug);
  if (!post) return { title: "Kaspar Skoda" };

  const title = `${post.title} · Kaspar Skoda`;
  const description = post.summary || plainText(post.body).slice(0, 160) || undefined;
  // Share preview: the post's first photo (small webp copy for uploads).
  const first = imageUrls(post.body, section, slug)[0];
  const image = first ? imageSources(first).src.replace("?w=lg", "?w=sm") : undefined;

  return {
    title,
    description,
    openGraph: { type: "article", siteName: "Kaspar Skoda", title, description, ...(image ? { images: [{ url: image }] } : {}) },
  };
}

export default async function PostPage({ section, slug }: { section: Section; slug: string }) {
  await connection();
  const post = await getPost(section, slug);
  if (!post) notFound();

  // Pixel sizes let the browser reserve space for each photo before it loads (no layout jumps).
  const sizes = await imageSizes(imageUrls(post.body, section, post.slug));

  return (
    <article box-="round" shear-="top" className="flex flex-col flex-1 min-w-0 min-h-0">
      <div className="flex justify-between">
        <span>{post.title}</span>
        <span>
          {post.date} · {post.type}
        </span>
      </div>
      <div className="content overflow-y-auto py-[1lh] flex flex-col gap-[1lh]">
        <Link href={`/${section}`} className="sm:hidden text-[var(--foreground2)]">
          ← zurück
        </Link>
        <h2>{post.title}</h2>
        <Lightbox>
          <PostBody body={post.body} section={section} slug={post.slug} layout={post.layout} sizes={sizes} lightbox />
        </Lightbox>
      </div>
    </article>
  );
}
