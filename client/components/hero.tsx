"use client";

import clsx from "clsx";
import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { HERO_SLIDES } from "./hero-slides";
import { PixelButton } from "./pixel-button";

const SLIDE_MS = 6500;

export function Hero() {
  const reduced = useReducedMotion();
  const [viewport, embla] = useEmblaCarousel({ loop: true, duration: 32 }, [
    Autoplay({
      delay: SLIDE_MS,
      playOnInit: false,
      stopOnInteraction: false,
      stopOnFocusIn: false,
    }),
  ]);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!embla) return;
    const autoplay = embla.plugins().autoplay;
    const select = () => setActive(embla.selectedScrollSnap());
    const play = () => setPlaying(true);
    const stop = () => setPlaying(false);
    embla
      .on("select", select)
      .on("autoplay:play", play)
      .on("autoplay:stop", stop);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      autoplay.play();
    return () => {
      embla
        .off("select", select)
        .off("autoplay:play", play)
        .off("autoplay:stop", stop);
    };
  }, [embla]);

  const move = useCallback(
    (go: () => void) => {
      go();
      const autoplay = embla?.plugins().autoplay;
      if (autoplay?.isPlaying()) autoplay.reset();
    },
    [embla],
  );

  const toggle = () => {
    const autoplay = embla?.plugins().autoplay;
    if (autoplay?.isPlaying()) autoplay.stop();
    else autoplay?.play();
  };

  return (
    <section
      id="top"
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative h-svh min-h-136 overflow-hidden bg-ink text-white"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") move(() => embla?.scrollPrev(!!reduced));
        if (e.key === "ArrowRight") move(() => embla?.scrollNext(!!reduced));
      }}
    >
      <div
        ref={viewport}
        className="h-full cursor-grab overflow-hidden active:cursor-grabbing"
      >
        <div className="flex h-full touch-pan-y">
          {HERO_SLIDES.map((slide, i) => (
            <div
              key={slide.image}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${HERO_SLIDES.length}`}
              aria-hidden={i !== active}
              data-active={i === active}
              className="relative h-full min-w-0 flex-[0_0_100%] overflow-hidden"
            >
              <Image
                src={slide.image}
                alt=""
                fill
                sizes="100vw"
                quality={85}
                loading="eager"
                fetchPriority={i === 0 ? "high" : "low"}
                draggable={false}
                style={
                  {
                    "--phone": slide.focus.phone,
                    "--wide": slide.focus.wide,
                  } as React.CSSProperties
                }
                className="hero-photo object-cover object-(--phone) select-none md:object-(--wide)"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/10 to-black/45" />
              <div className="absolute inset-0 hidden bg-linear-to-r from-black/45 to-transparent to-60% md:block" />

              <div className="absolute inset-x-0 bottom-0 px-5 pb-28 md:px-20 md:pb-24">
                <h2 className="display max-w-[13ch] overflow-hidden pb-1 text-[clamp(2.5rem,6.4vw,6rem)] text-balance">
                  <motion.span
                    className="block"
                    initial={false}
                    animate={
                      i === active || reduced ? { y: "0%" } : { y: "105%" }
                    }
                    transition={{
                      duration: 0.8,
                      delay: i === active ? 0.2 : 0.3,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {slide.title}
                  </motion.span>
                </h2>
                <PixelButton
                  href={slide.cta.href}
                  tabIndex={i === active ? undefined : -1}
                  className="mt-6 md:mt-8"
                >
                  {slide.cta.label}
                </PixelButton>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-5 bottom-7 flex items-center justify-between gap-6 md:right-8 md:left-20">
        {/* One thin bar per slide. The current one fills as its time runs. */}
        <div
          className="-mx-1 flex"
          data-playing={playing}
          style={{ "--slide-ms": `${SLIDE_MS}ms` } as React.CSSProperties}
        >
          {HERO_SLIDES.map((slide, i) => (
            <button
              key={slide.image}
              type="button"
              aria-label={`Show slide ${i + 1}: ${slide.title}`}
              aria-current={i === active}
              onClick={() => move(() => embla?.scrollTo(i, !!reduced))}
              className="group grid h-11 w-12 items-center px-1 md:w-20"
            >
              <span
                className={clsx(
                  "block overflow-hidden transition-[height,background-color] duration-300",
                  i === active
                    ? "h-1 bg-white/35"
                    : "h-0.5 bg-white/60 group-hover:bg-white",
                )}
              >
                {i === active && (
                  <span
                    key={`${active}-${playing}`}
                    className="slide-timer block h-full bg-brand"
                  />
                )}
              </span>
            </button>
          ))}
        </div>

        <div className="flex divide-x divide-white/40 border border-white/40 bg-black/25 backdrop-blur-sm">
          <Control
            label="Previous slide"
            onClick={() => move(() => embla?.scrollPrev(!!reduced))}
          >
            <ArrowLeft size={18} />
          </Control>
          <Control
            label={playing ? "Pause slides" : "Play slides"}
            onClick={toggle}
          >
            {playing ? (
              <Pause size={15} fill="currentColor" strokeWidth={0} />
            ) : (
              <Play size={15} fill="currentColor" strokeWidth={0} />
            )}
          </Control>
          <Control
            label="Next slide"
            onClick={() => move(() => embla?.scrollNext(!!reduced))}
          >
            <ArrowRight size={18} />
          </Control>
        </div>
      </div>

      <p role="status" className="sr-only">
        {!playing && `Slide ${active + 1} of ${HERO_SLIDES.length}`}
      </p>
    </section>
  );
}

function Control({
  label,
  ...props
}: { label: string } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-11 place-items-center transition-colors hover:bg-brand hover:text-ink focus-visible:bg-brand focus-visible:text-ink"
      {...props}
    />
  );
}
