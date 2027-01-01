/** Says that the shop is still working out the delivery price. The squares blink one after another. */
export const Calculating = () => (
  <span className="inline-flex items-center gap-2.5">
    <span aria-hidden className="flex gap-1">
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ animationDelay: `${i * 0.25}s`, animationDuration: "1.5s" }} className="pixel-blink size-2 bg-brand" />
      ))}
    </span>
    Calculating
  </span>
);
