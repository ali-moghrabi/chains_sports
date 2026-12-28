"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { productsApi } from "@/lib/products-api";
import { useToast } from "../toast";

const BUTTON = "h-12 flex-1 px-5 text-[15px] font-semibold transition-colors";
const NAMES_SHOWN = 5;

export function DeleteProducts({
  products,
  onClose,
  onDeleted,
}: {
  /** Names by id. */
  products: ReadonlyMap<string, string>;
  onClose: () => void;
  onDeleted: () => void;
}) {
  // Stays the same while the dialog slides away, when the selection is already empty.
  const [chosen] = useState(products);
  const [pending, setPending] = useState(false);
  const toast = useToast();
  const names = [...chosen.values()];

  const remove = async () => {
    if (pending) return;
    setPending(true);
    try {
      const deleted = await productsApi.remove([...chosen.keys()]);
      if (names.length === 1) toast.success("Product deleted", names[0]);
      else toast.success(deleted === 1 ? "1 product deleted" : `${deleted} products deleted`);
      onDeleted();
    } catch (error) {
      toast.error(names.length === 1 ? "Product not deleted" : "Products not deleted", errorText(error));
    }
    onClose();
  };

  return (
    <>
      <p className="mt-4 text-dust">
        {names.length === 1 ? "This product and its photos" : `These ${names.length} products and their photos`} will be deleted
        for good. To take {names.length === 1 ? "it" : "one"} out of the store for a while, edit it and turn off “Show in store”.
      </p>
      <ul className="mt-4 border-l-4 border-flare pl-4">
        {names.slice(0, NAMES_SHOWN).map((name, i) => (
          <li key={i} className="py-0.5 font-semibold wrap-break-word">
            {name}
          </li>
        ))}
        {names.length > NAMES_SHOWN && <li className="py-0.5 text-dust">and {names.length - NAMES_SHOWN} more</li>}
      </ul>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={onClose} className={`${BUTTON} border border-[#7a7263] hover:border-chalk`}>
          Cancel
        </button>
        <button
          type="button"
          aria-disabled={pending}
          onClick={() => void remove()}
          className={`${BUTTON} bg-flare text-ink hover:bg-[#ffa397] focus-visible:outline-chalk aria-disabled:opacity-70`}
        >
          {pending ? "Deleting…" : names.length === 1 ? "Delete" : `Delete ${names.length}`}
        </button>
      </div>
    </>
  );
}
