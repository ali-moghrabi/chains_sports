"use client";

import { useRef, useState } from "react";
import { errorText } from "@/lib/api";
import { categoriesApi, type Category } from "@/lib/categories-api";
import { FormError, SubmitButton, useRequest } from "../code-form";
import { FIELD, HINT, LABEL, Switch } from "../fields";
import { Select } from "../select";
import { useToast } from "../toast";
import type { Draft } from "./category-manager";

export function CategoryForm({
  draft: { category, parent },
  categories,
  onSaved,
}: {
  draft: Draft;
  categories: Category[];
  onSaved: (saved: Category) => Promise<void>;
}) {
  const { pending, error, setError, run } = useRequest();
  const toast = useToast();
  const [nameMissing, setNameMissing] = useState(false);
  const name = useRef<HTMLInputElement>(null);
  const mains = categories.filter((other) => other.parent === null && other.id !== category?.id);
  const hasSubcategories = categories.some((other) => other.parent === category?.id);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const input = {
      name: String(data.get("name")).trim(),
      slug: String(data.get("slug")).trim(),
      // A turned-off list is not in the form data. It is only off for main categories.
      parent: String(data.get("parent") ?? "") || null,
      visible: data.has("visible"),
    };
    if (!input.name) {
      setNameMissing(true);
      setError("Enter a name");
      name.current?.focus();
      return;
    }
    void run(async () => {
      try {
        await onSaved(await (category ? categoriesApi.update(category.id, input) : categoriesApi.create(input)));
      } catch (failure) {
        toast.error(category ? "Category not saved" : "Category not added", errorText(failure));
        throw failure;
      }
    });
  };

  return (
    <form noValidate onSubmit={onSubmit} className="mt-6 flex flex-1 flex-col gap-6">
      <div>
        <label htmlFor="category-name" className={LABEL}>
          Name
        </label>
        <input
          // React leaves out the autofocus attribute, which tells the panel where to put the focus when it opens.
          ref={(input) => {
            input?.setAttribute("autofocus", "");
            name.current = input;
          }}
          id="category-name"
          name="name"
          required
          maxLength={60}
          autoComplete="off"
          defaultValue={category?.name}
          aria-invalid={nameMissing}
          aria-describedby={nameMissing ? "category-error" : undefined}
          onChange={() => {
            if (!nameMissing) return;
            setNameMissing(false);
            setError("");
          }}
          className={FIELD}
        />
      </div>

      <div>
        <label htmlFor="category-parent" className={LABEL}>
          Inside
        </label>
        <Select
          id="category-parent"
          name="parent"
          defaultValue={parent ?? ""}
          disabled={hasSubcategories}
          aria-describedby={hasSubcategories ? "category-parent-hint" : undefined}
        >
          <option value="">None, it’s a main category</option>
          {mains.map((main) => (
            <option key={main.id} value={main.id}>
              {main.name}
            </option>
          ))}
        </Select>
        {hasSubcategories && (
          <p id="category-parent-hint" className={HINT}>
            It has subcategories, so it stays a main category.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="category-slug" className={LABEL}>
          Web address
        </label>
        <input
          id="category-slug"
          name="slug"
          maxLength={80}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={category?.slug}
          aria-describedby="category-slug-hint"
          className={FIELD}
        />
        <p id="category-slug-hint" className={HINT}>
          {category
            ? "Changing it breaks links people have already shared."
            : "The end of its link, such as long-sleeve-leotards. Leave empty to make it from the name."}
        </p>
      </div>

      <Switch
        id="category-visible"
        name="visible"
        label="Show in store"
        hint="Hiding a main category also hides its subcategories."
        defaultChecked={category?.visible ?? true}
      />

      <div className="mt-auto">
        <FormError id="category-error">{error}</FormError>
        <div className="mt-3">
          <SubmitButton pending={pending} busy="Saving…">
            {category ? "Save changes" : parent ? "Add subcategory" : "Add category"}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
