import clsx from "clsx";

/**
 * The base of every loading screen, in the store and in the dashboard. Give the Bones inside it
 * the sizes and places of what is coming, so nothing jumps when it arrives.
 * Pages show theirs through page-area.tsx, and lists that are fetched again through use-skeleton.ts.
 */
export function Skeleton({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" className={clsx("skeleton", className)}>
      <span className="sr-only">{label}</span>
      <div aria-hidden className="contents">
        {children}
      </div>
    </div>
  );
}

/** One grey shape. It takes its color from the text around it, so it fits light and dark pages. */
export const Bone = ({ className }: { className?: string }) => <span className={clsx("block bg-current/10", className)} />;

/** Repeats a part of a skeleton. */
export const times = (count: number, part: (index: number) => React.ReactNode) =>
  Array.from({ length: count }, (_, index) => part(index));
