export function Avatar({ name }: { name: string }) {
  const letter = [...name.trim()][0]?.toUpperCase();
  return (
    <span
      aria-hidden
      className="grid size-8 place-items-center rounded-full bg-brand text-[15px] leading-none font-bold text-ink transition-transform duration-200 group-hover:scale-110"
    >
      {letter}
    </span>
  );
}
