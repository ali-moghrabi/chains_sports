import { formatUsd, toCents } from "@/lib/money";
import type { Product, ProductColor, ProductInput, ProductVariant } from "@/lib/products-api";
import type { Photo } from "./photo-picker";

const NUMBERS = { lengthCm: "Length", widthCm: "Width", heightCm: "Height", weightKg: "Weight", maxUserKg: "Maximum user weight" };
export type NumberField = keyof typeof NUMBERS;

/** What is typed for one size and color. Empty: the product's own price, and stock that isn't counted. */
export type Cell = { price: string; stock: string };
export const EMPTY_CELL: Cell = { price: "", stock: "" };

/** The form while it is being filled in. Numbers stay text until saving, so half-typed ones are kept as they are. */
export type Draft = Omit<ProductInput, "photos" | "variants" | "price" | "code" | NumberField> &
  Record<NumberField, string> & {
    code: string;
    price: string;
    photos: Photo[];
    cells: Record<string, Cell>;
  };

/** Messages by the id of the field they belong to. */
export type Errors = Record<string, string>;

const dollars = (cents: number | null) => (cents === null ? "" : (cents / 100).toFixed(2));
const text = (value: number | null | undefined) => (value == null ? "" : String(value));

export const cellKey = (size: string | null, color: string | null) => JSON.stringify([size, color]);

/** Every size in every color, in the order of the form. One without either when there are none. */
export const combinations = ({ sizes, colors }: { sizes: string[]; colors: ProductColor[] }) =>
  (colors.length ? colors : [null]).flatMap((color) =>
    (sizes.length ? sizes : [null]).map((size) => ({ size, color, key: cellKey(size, color?.name ?? null) })),
  );

export const toDraft = (product?: Product): Draft => ({
  name: product?.name ?? "",
  slug: product?.slug ?? "",
  code: product?.code ?? "",
  category: product?.category ?? "",
  description: product?.description ?? "",
  price: dollars(product?.price ?? null),
  soldAs: product?.soldAs ?? "piece",
  photos: product?.photos.map((name) => ({ key: name, name })) ?? [],
  colors: product?.colors ?? [],
  sizes: product?.sizes ?? [],
  cells: Object.fromEntries(
    (product?.variants ?? []).map(({ size, color, price, stock }) => [
      cellKey(size, color),
      { price: dollars(price), stock: text(stock) },
    ]),
  ),
  sizeGuide: product?.sizeGuide ?? "",
  audiences: product?.audiences ?? [],
  levels: product?.levels ?? [],
  apparatus: product?.apparatus ?? [],
  material: product?.material ?? "",
  care: product?.care ?? "",
  lengthCm: text(product?.lengthCm),
  widthCm: text(product?.widthCm),
  heightCm: text(product?.heightCm),
  weightKg: text(product?.weightKg),
  maxUserKg: text(product?.maxUserKg),
  figCertified: product?.figCertified ?? false,
  featured: product?.featured ?? false,
  visible: product?.visible ?? true,
});

/** Turns the form into what the backend takes, or says what is wrong. Errors are in the order of the page. */
export function readDraft(draft: Draft): { errors: Errors } | { errors: null; input: Omit<ProductInput, "photos"> } {
  const errors: Errors = {};
  const { photos: _, cells, ...rest } = draft;

  if (!draft.name.trim()) errors["product-name"] = "Enter a name";
  if (!draft.category) errors["product-category"] = "Choose a category";
  const price = toCents(draft.price);
  if (price === null) errors["product-price"] = `Enter a price in dollars, such as ${formatUsd(2550)}`;

  const variants = combinations(draft).map(({ size, color, key }): ProductVariant => {
    const cell = cells[key] ?? EMPTY_CELL;
    const own = cell.price.trim() ? toCents(cell.price) : null;
    if (cell.price.trim() && own === null) errors[`price-${key}`] = "Check the prices per size and color";
    const stock = cell.stock.trim();
    if (stock && !/^\d{1,6}$/.test(stock)) errors[`stock-${key}`] = "Stock must be a whole number, such as 12";
    return { size, color: color?.name ?? null, price: own, stock: stock ? Number(stock) : null };
  });

  const numbers = {} as Record<NumberField, number | null>;
  for (const [field, label] of Object.entries(NUMBERS) as [NumberField, string][]) {
    const typed = draft[field].trim().replace(",", ".");
    if (typed && (!/^\d{1,5}(\.\d{1,2})?$/.test(typed) || !Number(typed))) {
      errors[`product-${field}`] = `${label} must be a number, such as 12.5`;
    }
    numbers[field] = typed ? Number(typed) : null;
  }

  if (Object.keys(errors).length || price === null) return { errors };
  return { errors: null, input: { ...rest, ...numbers, code: draft.code.trim() || null, price, variants } };
}
