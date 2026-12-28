"use client";

import clsx from "clsx";
import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { photoUrl } from "@/lib/products-api";
import { useToast } from "../toast";
import { MAX_PHOTOS } from "./options";

/** `name` is set once the photo is on the backend. A newly chosen one has its `file` and a `preview` until then. */
export type Photo = { key: string; name?: string; file?: File; preview?: string };

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const TOOL = "grid size-11 place-items-center bg-night/85 text-chalk transition-colors hover:bg-night hover:text-brand focus-visible:outline-offset-[-3px] disabled:invisible";

export function PhotoPicker({ photos, onChange }: { photos: Photo[]; onChange: (photos: Photo[]) => void }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const previews = useRef(new Set<string>());
  const toast = useToast();

  // Gives back the memory the previews used, once the form closes.
  useEffect(() => {
    const made = previews.current;
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const add = (files: File[]) => {
    const usable = files.filter((file) => TYPES.includes(file.type));
    const room = MAX_PHOTOS - photos.length;
    if (usable.length < files.length) toast.error("Some files weren’t added", "Choose JPG, PNG or WebP photos.");
    else if (usable.length > room) toast.error("Some photos weren’t added", `A product can have up to ${MAX_PHOTOS} photos.`);
    onChange([
      ...photos,
      ...usable.slice(0, room).map((file) => {
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        return { key: preview, file, preview };
      }),
    ]);
  };

  const move = (index: number, step: 1 | -1) => {
    const next = [...photos];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        add([...e.dataTransfer.files]);
      }}
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo, index) => (
          <li key={photo.key} className="relative aspect-square overflow-hidden border border-night-line bg-night">
            {/* A plain <img>: a preview only exists in this browser, so Next.js can't resize it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.preview ?? (photo.name && photoUrl(photo.name))}
              alt={`Photo ${index + 1}`}
              className="absolute inset-0 size-full object-cover"
            />
            {index === 0 && <span className="absolute top-0 left-0 bg-brand px-2.5 py-1 text-sm font-semibold text-ink">Main</span>}
            <button
              type="button"
              aria-label={`Remove photo ${index + 1}`}
              onClick={() => onChange(photos.filter((other) => other !== photo))}
              className={clsx(TOOL, "absolute top-0 right-0")}
            >
              <X size={18} aria-hidden />
            </button>
            {photos.length > 1 && (
              <div className="absolute inset-x-0 bottom-0 flex justify-between">
                <button type="button" aria-label={`Move photo ${index + 1} earlier`} disabled={index === 0} onClick={() => move(index, -1)} className={TOOL}>
                  <ChevronLeft size={20} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Move photo ${index + 1} later`}
                  disabled={index === photos.length - 1}
                  onClick={() => move(index, 1)}
                  className={TOOL}
                >
                  <ChevronRight size={20} aria-hidden />
                </button>
              </div>
            )}
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li className={photos.length ? "aspect-square" : "col-span-full h-44"}>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className={clsx(
                "flex size-full flex-col items-center justify-center gap-2 border border-dashed px-3 text-center text-[15px] font-semibold transition-colors hover:border-brand hover:text-brand",
                over ? "border-brand bg-night-lift text-brand" : "border-[#7a7263]",
              )}
            >
              <ImagePlus size={26} aria-hidden />
              Add photos
              {!photos.length && <span className="text-sm font-normal text-dust">or drop them here. The first one is the main photo.</span>}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        multiple
        accept={TYPES.join(",")}
        aria-label="Add photos"
        tabIndex={-1}
        onChange={(e) => {
          add([...(e.target.files ?? [])]);
          // So choosing the same file again also counts as a change.
          e.target.value = "";
        }}
        className="sr-only"
      />
    </div>
  );
}
