const STEPS = [
  { title: "You order", text: "Sign in, fill your cart and tell us where you are." },
  { title: "We send the delivery price", text: "We check your order, its weight and your area." },
  { title: "You confirm", text: "Nothing is final before you say yes. Then pay cash at your door." },
];

/** How an order goes, on yellow or white. */
export const Steps = () => (
  <ol>
    {STEPS.map(({ title, text }, i) => (
      <li key={title} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-4 border-t border-ink/30 py-5 first:border-0 first:pt-0 last:pb-0">
        <span aria-hidden className="grid size-11 place-items-center bg-ink text-lg font-bold text-brand">
          {i + 1}
        </span>
        <div>
          <h3 className="text-xl font-bold">{title}</h3>
          <p className="mt-1">{text}</p>
        </div>
      </li>
    ))}
  </ol>
);
