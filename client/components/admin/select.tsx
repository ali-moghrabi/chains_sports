import clsx from "clsx";
import { ChevronDown } from "lucide-react";

/**
 * The dashboard's dropdown. It is a normal <select>, used the same way with <option>s inside,
 * so forms, keyboards and screen readers work as usual. globals.css (.select) draws the list.
 */
export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={clsx("select peer", className)} {...props}>
        {children}
      </select>
      <ChevronDown
        size={20}
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-dust transition-[rotate,color] duration-200 peer-open:rotate-180 peer-open:text-brand peer-disabled:opacity-60 motion-reduce:transition-none"
      />
    </div>
  );
}
