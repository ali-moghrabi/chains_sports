"use client";

import type { ProductColor } from "@/lib/products-api";
import { FIELD, HINT, LABEL } from "../fields";
import { type Cell, combinations, EMPTY_CELL, type Errors } from "./draft";
import { Swatch } from "./option-pickers";

type Props = {
  sizes: string[];
  colors: ProductColor[];
  cells: Record<string, Cell>;
  /** The product's own price, shown where a row has none. */
  price: string;
  errors: Errors;
  onChange: (cells: Record<string, Cell>) => void;
};

/** Stock and price for every size and color, or one stock field when the product has neither. */
export function VariantTable({ sizes, colors, cells, price, errors, onChange }: Props) {
  const rows = combinations({ sizes, colors });
  const get = (key: string) => cells[key] ?? EMPTY_CELL;
  const set = (key: string, change: Partial<Cell>) => onChange({ ...cells, [key]: { ...get(key), ...change } });
  const problem = rows.flatMap(({ key }) => errors[`price-${key}`] ?? errors[`stock-${key}`] ?? [])[0];
  const describedBy = problem ? "variant-error" : "stock-hint";

  const stockField = (key: string, label?: string) => (
    <input
      id={`stock-${key}`}
      aria-label={label}
      inputMode="numeric"
      autoComplete="off"
      placeholder="Not counted"
      value={get(key).stock}
      aria-invalid={!!errors[`stock-${key}`]}
      aria-describedby={describedBy}
      onChange={(e) => set(key, { stock: e.target.value })}
      className={FIELD}
    />
  );
  const hint = (
    <>
      <p id="stock-hint" className={HINT}>
        Leave stock empty if you don’t count it. The product can then always be ordered. 0 means sold out.
      </p>
      {problem && (
        <p id="variant-error" className="mt-2 text-[15px] font-medium text-flare">
          {problem}
        </p>
      )}
    </>
  );

  if (!sizes.length && !colors.length) {
    return (
      <div>
        <label htmlFor={`stock-${rows[0].key}`} className={LABEL}>
          Stock
        </label>
        <div className="max-w-60">{stockField(rows[0].key)}</div>
        {hint}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h3 className="text-[15px] font-semibold">Stock and prices</h3>
        {rows.length > 1 && (
          <button
            type="button"
            onClick={() => onChange({ ...cells, ...Object.fromEntries(rows.map(({ key }) => [key, get(rows[0].key)])) })}
            className="h-11 text-sm font-semibold text-brand underline-offset-4 hover:underline"
          >
            Copy the first row to all
          </button>
        )}
      </div>
      <table className="w-full table-fixed text-left">
        <thead className="text-sm text-dust">
          <tr>
            <th className="pb-2 font-medium">Option</th>
            <th className="w-[32%] pb-2 pl-2 font-medium">Price ($)</th>
            <th className="w-[32%] pb-2 pl-2 font-medium">Stock</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ size, color, key }) => {
            const label = [size, color?.name].filter(Boolean).join(", ");
            return (
              <tr key={key} className="border-t border-night-line">
                <th scope="row" className="py-2 pr-2 font-semibold">
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 wrap-anywhere">
                    {color && <Swatch hex={color.hex} />}
                    {label}
                  </span>
                </th>
                <td className="py-2 pl-2">
                  <input
                    id={`price-${key}`}
                    aria-label={`Price of ${label}`}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={price || "0.00"}
                    value={get(key).price}
                    aria-invalid={!!errors[`price-${key}`]}
                    aria-describedby={describedBy}
                    onChange={(e) => set(key, { price: e.target.value })}
                    className={FIELD}
                  />
                </td>
                <td className="py-2 pl-2">{stockField(key, `Stock of ${label}`)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={HINT}>A row without a price uses the product’s price.</p>
      {hint}
    </div>
  );
}
