import clsx from "clsx";
import { Plus } from "lucide-react";
import { APPARATUS, AUDIENCES, LEVELS } from "@/components/admin/products/options";
import type { StoreProduct } from "@/lib/store-api";

const labels = (options: { value: string; label: string }[], values: string[]) =>
  options.filter(({ value }) => values.includes(value)).map(({ label }) => label);

/** Description, facts and care, in sections that open. Leaves out everything the admin left empty. */
export function ProductDetails({ product }: { product: StoreProduct }) {
  const { description, care, levels, lengthCm, widthCm, heightCm } = product;
  const measures = [
    [lengthCm, "long"],
    [widthCm, "wide"],
    [heightCm, "high"],
  ].flatMap(([value, side]) => (value ? [`${value} cm ${side}`] : []));

  const facts: [string, React.ReactNode][] = [
    ["Made for", labels(AUDIENCES, product.audiences).join(", ")],
    ["Level", levels.length > 0 && <Levels levels={levels} />],
    ["Used on", labels(APPARATUS, product.apparatus).join(", ")],
    ["Certified", product.figCertified && "FIG, for competitions"],
    ["Material", product.material],
    ["Measures", measures.join(", ")],
    ["Weight", product.weightKg && `${product.weightKg} kg`],
    ["Holds up to", product.maxUserKg && `${product.maxUserKg} kg`],
    ["Product code", product.code],
  ];
  const known = facts.filter(([, value]) => value);

  return (
    <div className="border-b border-black/15 empty:hidden">
      {description && (
        <Section title="Description" open>
          <p className="max-w-prose text-lg leading-relaxed wrap-anywhere whitespace-pre-line">{description}</p>
        </Section>
      )}
      {known.length > 0 && (
        <Section title="Details" open>
          <dl>
            {known.map(([label, value], i) => (
              <div key={label} className={clsx("grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 py-3 sm:grid-cols-[11rem_minmax(0,1fr)]", i > 0 && "border-t border-black/8")}>
                <dt className="text-steel">{label}</dt>
                <dd className="font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      {care && (
        <Section title="Care">
          <p className="max-w-prose leading-relaxed wrap-anywhere whitespace-pre-line">{care}</p>
        </Section>
      )}
    </div>
  );
}

function Section({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-t border-black/15">
      <summary className="group/summary flex cursor-pointer list-none items-center justify-between py-5 text-xl font-bold focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span className="grid size-8 place-items-center transition-colors group-hover/summary:bg-brand">
          <Plus size={20} aria-hidden className="transition-transform duration-300 group-open:rotate-45" />
        </span>
      </summary>
      <div className="pb-7">{children}</div>
    </details>
  );
}

/** Three squares, filled for the levels it suits. */
function Levels({ levels }: { levels: string[] }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span aria-hidden className="flex gap-1">
        {LEVELS.map(({ value }) => (
          <span key={value} className={clsx("size-4 border border-ink", levels.includes(value) && "bg-brand")} />
        ))}
      </span>
      {labels(LEVELS, levels).join(", ")}
    </span>
  );
}
