"use client";

import clsx from "clsx";
import { Plus } from "lucide-react";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import { errorText } from "@/lib/api";
import { categoriesApi, type Category } from "@/lib/categories-api";
import { Panel } from "../../panel";
import { useSkeleton } from "../../use-skeleton";
import { CategoryListSkeleton } from "../skeletons";
import { useToast } from "../toast";
import { CategoryForm } from "./category-form";
import { CategoryList } from "./category-list";
import { DeleteCategory } from "./delete-category";

/** What the side panel is working on: an existing category, or a new one under `parent`. */
export type Draft = { category?: Category; parent: string | null };

export function CategoryManager({ initial }: { initial: Category[] }) {
  const [categories, setCategories] = useState(initial);
  const [fetching, setFetching] = useState(false);
  const loading = useSkeleton(fetching);
  const toast = useToast();
  // Read out by screen readers only. The rest of us see the row move.
  const [moved, setMoved] = useState("");
  // Each panel keeps its content while it slides away, so "open" is separate. A new key starts it fresh.
  const [form, setForm] = useState<{ open: boolean; key: number; draft: Draft }>({ open: false, key: 0, draft: { parent: null } });
  const [removal, setRemoval] = useState<{ open: boolean; key: number; category?: Category }>({ open: false, key: 0 });

  const edit = (draft: Draft) => {
    setForm(({ key }) => ({ open: true, key: key + 1, draft }));
  };
  const closeForm = () => setForm((current) => ({ ...current, open: false }));
  const closeRemoval = () => setRemoval((current) => ({ ...current, open: false }));

  /** Shows what the database holds now, which may include another admin's changes. */
  const refresh = async (title: string, name = "") => {
    toast.success(title, name);
    setFetching(true);
    try {
      setCategories(await categoriesApi.list());
    } catch {
      toast.error("This list is out of date", "Reload the page to see the latest categories.");
    } finally {
      setFetching(false);
    }
  };

  const reorder = async (parent: string | null, siblings: Category[], text: string) => {
    const before = categories;
    setCategories([...categories.filter((category) => category.parent !== parent), ...siblings]);
    try {
      await categoriesApi.order(parent, siblings.map((category) => category.id));
      setMoved(text);
    } catch (error) {
      setCategories(before);
      toast.error("New order not saved", errorText(error));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="display text-3xl md:text-4xl">Categories</h1>
          <button
            type="button"
            onClick={() => edit({ parent: null })}
            className="flex h-11 items-center gap-2 bg-brand pr-5 pl-4 text-[15px] font-semibold text-ink transition-colors hover:bg-[#ffcb2e] focus-visible:outline-chalk"
          >
            <Plus size={20} aria-hidden /> Add category
          </button>
        </div>
        <p role="status" className="sr-only">
          {moved}
        </p>

        {categories.length ? (
          <div className="relative">
            {/* Stays in place under the skeleton, so the page keeps its height and the pressed button its focus. */}
            <div className={clsx(loading && "pointer-events-none opacity-0")}>
              <CategoryList
                categories={categories}
                onReorder={reorder}
                onEdit={edit}
                onDelete={(category) => setRemoval(({ key }) => ({ open: true, key: key + 1, category }))}
              />
            </div>
            {loading && (
              <CategoryListSkeleton
                className="absolute inset-0"
                subs={categories
                  .filter(({ parent }) => !parent)
                  .map((main) => categories.filter(({ parent }) => parent === main.id).length)}
              />
            )}
          </div>
        ) : (
          <div className="border border-dashed border-night-line px-6 py-16 text-center">
            <p className="text-lg font-semibold">No categories yet</p>
            <p className="mx-auto mt-2 max-w-sm text-dust">
              Categories group your products in the store. You can put subcategories inside each one.
            </p>
          </div>
        )}
      </div>

      <Panel
        open={form.open}
        onClose={closeForm}
        side="right"
        title={form.draft.category ? "Edit category" : form.draft.parent ? "Add subcategory" : "Add category"}
        dark
        className="overflow-y-auto p-5 md:p-7"
      >
        <CategoryForm
          key={form.key}
          draft={form.draft}
          categories={categories}
          onSaved={async (saved) => {
            closeForm();
            await refresh(form.draft.category ? "Category saved" : "Category added", saved.name);
          }}
        />
      </Panel>

      <Panel open={removal.open} onClose={closeRemoval} side="center" title="Delete category" dark className="p-5 md:p-7">
        {removal.category && (
          <DeleteCategory
            key={removal.key}
            category={removal.category}
            subcategories={categories.filter((category) => category.parent === removal.category?.id).length}
            onClose={closeRemoval}
            onDeleted={async () => {
              closeRemoval();
              await refresh("Category deleted", removal.category?.name);
            }}
          />
        )}
      </Panel>
    </MotionConfig>
  );
}
