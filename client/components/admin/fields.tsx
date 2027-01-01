import clsx from "clsx";

export const FIELD =
  "h-13 w-full border border-[#7a7263] bg-night px-4 text-base outline-none transition-[box-shadow,border-color] placeholder:text-dust/70 focus:border-brand focus:shadow-[0_4px_0_0_var(--color-brand)] aria-invalid:border-flare disabled:opacity-60";
export const LABEL = "mb-2 block text-[15px] font-semibold";
export const HINT = "mt-3 text-sm text-dust";
export const YELLOW_BUTTON =
  "flex h-11 items-center justify-center gap-2 bg-brand px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-[#ffcb2e] focus-visible:outline-chalk aria-disabled:opacity-70";
export const LINE_BUTTON =
  "flex h-11 items-center justify-center gap-2 border border-[#7a7263] px-5 text-[15px] font-semibold transition-colors hover:border-chalk";

/** An on/off switch with its text. Works in a plain form (`name`, `defaultChecked`) or with `checked`. */
export function Switch({ id, label, hint, ...props }: { id: string; label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-[15px] font-semibold">{label}</span>
        {hint && (
          <span id={`${id}-hint`} className="mt-1 block text-sm text-dust">
            {hint}
          </span>
        )}
      </span>
      <span className="relative h-7 w-12 shrink-0">
        <input
          type="checkbox"
          role="switch"
          id={id}
          aria-label={label}
          aria-describedby={hint && `${id}-hint`}
          className="peer absolute inset-0 size-full cursor-pointer appearance-none border border-[#7a7263] bg-night transition-colors checked:border-brand checked:bg-brand"
          {...props}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 left-1 size-5 bg-dust transition-[translate,background-color] duration-200 peer-checked:translate-x-5 peer-checked:bg-ink motion-reduce:transition-none"
        />
      </span>
    </label>
  );
}

/** A square checkbox. `mixed` draws a dash: some, but not all, are ticked. */
export function Checkbox({ mixed = false, className, ...props }: { mixed?: boolean } & React.ComponentProps<"input">) {
  return (
    <input
      type="checkbox"
      ref={(input) => {
        if (input) input.indeterminate = mixed;
      }}
      className={clsx("checkbox", className)}
      {...props}
    />
  );
}

/** Choices of which any number can be on. */
export function Chips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className={LABEL}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex h-11 cursor-pointer items-center border border-[#7a7263] px-4 text-[15px] transition-colors select-none hover:border-chalk has-checked:border-brand has-checked:bg-brand has-checked:font-semibold has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-brand"
          >
            <input
              type="checkbox"
              checked={value.includes(option.value)}
              onChange={(e) =>
                // Kept in the order of the options, whatever order they were ticked in.
                onChange(
                  options
                    .map((other) => other.value)
                    .filter((other) => (other === option.value ? e.target.checked : value.includes(other))),
                )
              }
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A titled box of a form. */
export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-night-line bg-night-side p-5 md:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6">{children}</div>
    </section>
  );
}

/** What is wrong with the field `id`, if anything. */
export function Problem({ id, errors }: { id: string; errors: Record<string, string | undefined> }) {
  if (!errors[id]) return null;
  return (
    <p id={`${id}-error`} className="mt-2 text-[15px] font-medium text-flare">
      {errors[id]}
    </p>
  );
}
