import type { Category } from "@/lib/categories-api";

/** <option>s for every category, each main one followed by its subcategories. */
export function CategoryOptions({ categories }: { categories: Category[] }) {
  return categories
    .filter((category) => category.parent === null)
    .flatMap((main) => [
      <option key={main.id} value={main.id}>
        {main.name}
      </option>,
      ...categories
        .filter((category) => category.parent === main.id)
        .map((sub) => (
          <option key={sub.id} value={sub.id}>
            {main.name} / {sub.name}
          </option>
        )),
    ]);
}
