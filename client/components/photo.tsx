"use client";

import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";

/**
 * A photo that fills its box, with a skeleton behind it until it has loaded. The photo itself is
 * never hidden or faded in, because that would make the page slower to show it.
 */
export function Photo({ onLoad, ...props }: Omit<React.ComponentProps<typeof Image>, "fill">) {
  const [settled, setSettled] = useState(false);
  return (
    <>
      <span aria-hidden className={clsx("absolute inset-0", !settled && "skeleton")} />
      <Image
        {...props}
        fill
        onLoad={(e) => {
          setSettled(true);
          onLoad?.(e);
        }}
        onError={() => setSettled(true)}
      />
    </>
  );
}
