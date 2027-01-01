"use client";

import clsx from "clsx";
import { Expand } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Image from "next/image";
import { useEffect, useState, ViewTransition } from "react";
import { Panel } from "../panel";
import { Photo } from "../photo";
import { PhotoStrip, StripArrows, useStrip } from "./photo-strip";
import { NoPhoto } from "./product-card";

// Wide photos are cut to a square and drawn wider than it. See PHOTO_SIZES in product-card.tsx.
const STAGE_SIZES = "(min-width: 1024px) 80vw, 96vw";

export function Gallery({ slug, name, photos }: { slug: string; name: string; photos: string[] }) {
  const strip = useStrip(photos.length);
  const [viewer, setViewer] = useState(false);
  const many = photos.length > 1;

  if (!photos.length) {
    return (
      <div className="relative aspect-square bg-[#e8e6de]">
        <NoPhoto />
      </div>
    );
  }

  return (
    <div className={clsx("lg:grid lg:gap-4", many && "lg:grid-cols-[5rem_minmax(0,1fr)]")}>
      {many && (
        <MotionConfig reducedMotion="user">
          <ul className="flex flex-col gap-2 max-lg:hidden">
            {photos.map((photo, i) => (
              <li key={photo}>
                <button
                  type="button"
                  aria-label={`Show photo ${i + 1} of ${photos.length}`}
                  aria-current={i === strip.index}
                  onClick={() => strip.goTo(i)}
                  className="group relative block aspect-square w-full bg-[#e8e6de] focus-visible:outline-ink"
                >
                  <Image
                    src={photo}
                    alt=""
                    fill
                    sizes="120px"
                    className={clsx(
                      "object-cover transition-opacity",
                      i !== strip.index && "opacity-60 group-hover:opacity-100",
                    )}
                  />
                  {i === strip.index && (
                    <motion.span
                      layoutId="photo-frame"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      className="absolute inset-0 border-3 border-brand"
                    />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </MotionConfig>
      )}

      <section aria-label="Photos" className="relative">
        <PhotoStrip strip={strip} className="bg-[#e8e6de]">
          {photos.map((photo, i) => {
            const image = (
              <Photo
                src={photo}
                alt={many ? `${name}, photo ${i + 1} of ${photos.length}` : name}
                sizes={STAGE_SIZES}
                quality={85}
                loading={i ? "lazy" : "eager"}
                fetchPriority={i ? "auto" : "high"}
                className="object-cover"
              />
            );
            return (
              <button
                key={photo}
                type="button"
                tabIndex={i === strip.index ? undefined : -1}
                aria-label={`See photo ${i + 1} in full`}
                onClick={() => setViewer(true)}
                className="relative aspect-square cursor-zoom-in overflow-hidden focus-visible:-outline-offset-4"
              >
                {i ? (
                  image
                ) : (
                  <ViewTransition name={`product-${slug}`} share="product-photo" default="none">
                    <div className="absolute inset-0">{image}</div>
                  </ViewTransition>
                )}
              </button>
            );
          })}
        </PhotoStrip>

        <span aria-hidden className="pointer-events-none absolute top-4 right-4 grid size-11 place-items-center bg-ink text-white">
          <Expand size={18} />
        </span>
        {many && (
          <>
            <StripArrows strip={strip} className="absolute right-0 bottom-0 max-lg:hidden" />
            {/* One bar per photo, like the slides on the home page. */}
            <div aria-hidden className="absolute inset-x-5 bottom-4 flex gap-1.5 lg:hidden">
              {photos.map((photo, i) => (
                <span
                  key={photo}
                  className={clsx(
                    "h-1 flex-1 shadow-[0_0_0_1px_rgb(0_0_0/0.25)] transition-colors duration-300",
                    i === strip.index ? "bg-brand" : "bg-white/80",
                  )}
                />
              ))}
            </div>
            <p role="status" className="sr-only">
              Photo {strip.index + 1} of {photos.length}
            </p>
          </>
        )}
      </section>

      <Panel open={viewer} onClose={() => setViewer(false)} side="full" title={name} dark className="px-5 pt-3 pb-5 md:px-8">
        {viewer && <Viewer photos={photos} name={name} start={strip.index} />}
      </Panel>
    </div>
  );
}

/** The whole photo, uncut. Only made when it opens, so its large photos don't slow down the page. */
function Viewer({ photos, name, start }: { photos: string[]; name: string; start: number }) {
  const strip = useStrip(photos.length, start);
  const many = photos.length > 1;

  // On the window, so the arrow keys also work while the close button has the focus.
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      strip.goTo(strip.index + (e.key === "ArrowLeft" ? -1 : 1));
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PhotoStrip strip={strip} className="mt-3 min-h-0 flex-1">
        {photos.map((photo, i) => (
          <div key={photo} className="relative">
            <Image
              src={photo}
              alt={`${name}, photo ${i + 1} of ${photos.length}`}
              fill
              sizes="100vw"
              quality={85}
              className="object-contain"
            />
          </div>
        ))}
      </PhotoStrip>
      {many && (
        <div className="mt-4 flex items-center justify-between">
          <p role="status" className="font-semibold tabular-nums">
            {strip.index + 1} / {photos.length}
          </p>
          <StripArrows strip={strip} className="border border-white/25" />
        </div>
      )}
    </div>
  );
}
