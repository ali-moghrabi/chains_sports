"use client";

import { errorText } from "@/lib/api";
import { categoriesApi, type Category } from "@/lib/categories-api";
import { FormError, useRequest } from "../code-form";
import { useToast } from "../toast";

const BUTTON = "h-12 flex-1 px-5 text-[15px] font-semibold transition-colors";

export function DeleteCategory({
  category,
  subcategories,
  onClose,
  onDeleted,
}: {
  category: Category;
  subcategories: number;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const { pending, error, run } = useRequest();
  const toast = useToast();
  const blocked = subcategories > 0;

  return (
    <>
      <p className="mt-4 wrap-break-word text-dust">
        <strong className="font-semibold text-chalk">{category.name}</strong>{" "}
        {blocked
          ? `still has ${subcategories === 1 ? "1 subcategory" : `${subcategories} subcategories`}. Move or delete ${subcategories === 1 ? "it" : "them"} first.`
          : "will be deleted for good. To take it out of the store for a while, edit it and turn off “Show in store”."}
      </p>
      <div className="mt-3">
        <FormError id="delete-error">{error}</FormError>
      </div>
      <div className="mt-3 flex gap-3">
        <button type="button" onClick={onClose} className={`${BUTTON} border border-[#7a7263] hover:border-chalk`}>
          {blocked ? "Close" : "Cancel"}
        </button>
        {!blocked && (
          <button
            type="button"
            aria-disabled={pending}
            onClick={() =>
              void run(async () => {
                try {
                  await categoriesApi.remove(category.id);
                } catch (failure) {
                  toast.error("Category not deleted", errorText(failure));
                  throw failure;
                }
                await onDeleted();
              })
            }
            className={`${BUTTON} bg-flare text-ink hover:bg-[#ffa397] focus-visible:outline-chalk aria-disabled:opacity-70`}
          >
            {pending ? "Deleting…" : "Delete"}
          </button>
        )}
      </div>
    </>
  );
}
