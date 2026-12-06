import { imageSources, markdownToHtml } from "@/lib/render";
import type { About } from "@/lib/post-types";

// Text and portrait. Fixed breakpoint: below xl the portrait sits above the text,
// from xl on it gets its own 36ch column on the right. showImage={false} leaves the
// portrait out (the phone home page).
export default function AboutMe({
  about,
  imageSize,
  showImage = true,
}: {
  about: About;
  imageSize?: { width: number; height: number } | null;
  showImage?: boolean;
}) {
  return (
    <div box-="round" shear-="top" className="w-full flex flex-col">
      <div><span>About me</span></div>
      <div className="content w-full flex flex-col xl:flex-row-reverse xl:items-start gap-[3ch] overflow-y-auto pt-[1ch]">
        {showImage && about.image && (
          <figure box-="round" shear-="top" className="flex flex-col w-[28ch] xl:w-[36ch] shrink-0">
            <div><span>portrait</span></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              {...imageSources(about.image)}
              sizes="(min-width: 80rem) 36ch, 28ch"
              width={imageSize?.width}
              height={imageSize?.height}
              alt="Portrait"
              fetchPriority="high"
              decoding="async"
              className="block w-full h-auto"
            />
          </figure>
        )}

        <div className="flex flex-col gap-[3ch] min-w-0 flex-1">
          <h3>{about.heading}</h3>

          <div className="md reading about-text text-pretty" dangerouslySetInnerHTML={{ __html: markdownToHtml(about.body) }} />

          <div className="flex flex-col">
            <em>location.......{about.location}</em>
            <em>Available......<strong>{about.availability}</strong></em>
          </div>
        </div>
      </div>
    </div>
  );
}
