import clsx from "clsx";
import { ChevronDown } from "lucide-react";

const BOX = clsx(
  "block w-full border bg-white px-4 text-base outline-none",
  "shadow-[0_0_0_0_var(--color-brand)] transition-[box-shadow,border-color] duration-200",
  "focus:border-ink focus:shadow-[0_4px_0_0_var(--color-brand)]",
);

type Own = { name: string; label: string; hint?: string; error?: string; className?: string };
type Props = Own &
  (
    | ({ as?: "input" } & React.ComponentProps<"input">)
    | ({ as: "textarea" } & React.ComponentProps<"textarea">)
    | ({ as: "select" } & React.ComponentProps<"select">)
  );

/** A labelled field of the store's forms, with its hint or what is wrong under it. */
export function Field({ as: Tag = "input", name, label, hint, error, className, ...input }: Props) {
  const about = error ?? hint;
  const Box = Tag as React.ElementType;
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-2 block text-[15px] font-semibold">
        {label}
      </label>
      <div className="relative">
        <Box
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={about ? `${name}-about` : undefined}
          className={clsx(
            BOX,
            error ? "border-signal" : "border-ink/45 hover:border-ink",
            Tag === "textarea" ? "h-24 resize-none py-3" : "h-13",
            Tag === "select" && "cursor-pointer appearance-none pr-12",
          )}
          {...input}
        />
        {Tag === "select" && (
          <ChevronDown size={20} aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2" />
        )}
      </div>
      {about && (
        <p id={`${name}-about`} className={clsx("mt-2 text-sm", error ? "font-medium text-signal" : "text-steel")}>
          {about}
        </p>
      )}
    </div>
  );
}
