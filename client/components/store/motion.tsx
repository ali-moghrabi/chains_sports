"use client";

import { motion, MotionConfig } from "motion/react";
import { useSyncExternalStore } from "react";

const never = () => () => {};
/** false while the page that came from the server wakes up, true for everything that appears later. */
const useArrivedLater = () => useSyncExternalStore(never, () => true, () => false);

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = {
  as?: "div" | "li";
  /** Its place among its neighbors, which rise one after another. */
  order?: number;
  className?: string;
  children: React.ReactNode;
};

/**
 * Rises into place when it scrolls into view. On the first page of a visit it only moves and is
 * never see-through, so the photos and text can be seen before the animations have loaded.
 */
export function Rise({ as = "div", order = 0, ...props }: Props) {
  const later = useArrivedLater();
  const Tag = motion[as];
  return (
    <Tag
      initial={{ y: 36, opacity: later ? 0 : 1 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.6, delay: order * 0.07, ease: EASE }}
      {...props}
    />
  );
}

/** Turns movement off for people whose device asks for less of it. */
export const StoreMotion = ({ children }: { children: React.ReactNode }) => (
  <MotionConfig reducedMotion="user">{children}</MotionConfig>
);
