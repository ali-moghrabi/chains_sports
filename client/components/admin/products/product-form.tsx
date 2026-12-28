"use client";

import clsx from "clsx";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { errorText } from "@/lib/api";
import type { Category } from "@/lib/categories-api";
import { type Product, productsApi } from "@/lib/products-api";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { Chips, FIELD, HINT, LABEL, LINE_BUTTON, Switch, YELLOW_BUTTON } from "../fields";
import { Select } from "../select";
import { useToast } from "../toast";
import { CategoryOptions } from "./category-options";
import { type Draft, type Errors, type NumberField, readDraft, toDraft } from "./draft";
import { ColorPicker, SizePicker } from "./option-pickers";
import { APPARATUS, AUDIENCES, LEVELS, SOLD_AS } from "./options";
import { type Photo, PhotoPicker } from "./photo-picker";
import { lastListPath } from "./use-products";
import { VariantTable } from "./variant-table";

const AREA = clsx(FIELD, "h-auto resize-y py-3 leading-relaxed");

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [draft, setDraft] = useState(() => toDraft(product));
  const [errors, setErrors] = useState<Errors>({});
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState("");
  const router = useRouter();
  const toast = useToast();

  const set = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setChanged(true);
    // The messages come back at the next save if something is still wrong.
    if (Object.keys(errors).length) setErrors({});
  };

  // Asks before closing or reloading the tab while something isn't saved.
  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  /** Sends the new photos and gives back all names. Those that arrive are remembered, so trying again is quick. */
  const uploadPhotos = async (photos: Photo[]): Promise<string[]> => {
    const sent = await Promise.allSettled(
      photos.map(async (photo) => {
        if (photo.name) return photo.name;
        return productsApi.uploadPhoto(await shrinkPhoto(photo.file!));
      }),
    );
    setDraft((current) => ({
      ...current,
      photos: current.photos.map((photo) => {
        const result = sent[photos.findIndex((other) => other.key === photo.key)];
        return result?.status === "fulfilled" ? { ...photo, name: result.value } : photo;
      }),
    }));
    const failure = sent.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
    return sent.map((result) => (result as PromiseFulfilledResult<string>).value);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const result = readDraft(draft);
    if (result.errors) {
      const ids = Object.keys(result.errors);
      setErrors(result.errors);
      const first = document.getElementById(ids[0]);
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "center" });
      toast.error(
        ids.length === 1 ? result.errors[ids[0]] : `${ids.length} fields need a look`,
        product ? "Your changes aren’t saved yet." : "The product isn’t added yet.",
      );
      return;
    }
    try {
      setBusy(draft.photos.some((photo) => !photo.name) ? "Uploading…" : "Saving…");
      const input = { ...result.input, photos: await uploadPhotos(draft.photos) };
      setBusy("Saving…");
      const saved = await (product ? productsApi.update(product.id, input) : productsApi.create(input));
      setChanged(false);
      toast.success(product ? "Product saved" : "Product added", saved.name);
      // A new product is at the top of the full list. An edited one is where the admin found it.
      router.push(product ? lastListPath() : "/admin/products");
    } catch (error) {
      toast.error(product ? "Product not saved" : "Product not added", errorText(error));
      setBusy("");
    }
  };

  /** What a text field needs, by the name of its part of the form. */
  const field = (name: "name" | "slug" | "code" | "price" | "description" | "sizeGuide" | "material" | "care" | NumberField) => {
    const id = `product-${name}`;
    return {
      id,
      value: draft[name],
      autoComplete: "off",
      "aria-invalid": !!errors[id],
      "aria-describedby": errors[id] ? `${id}-error` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set({ [name]: e.target.value }),
    };
  };

  return (
    <form noValidate onSubmit={save}>
      <div className="sticky top-16 z-20 -mx-5 -mt-8 flex items-center gap-3 border-b border-night-line bg-night px-5 py-4 md:-mx-10 md:-mt-10 md:px-10 lg:top-0">
        <button
          type="button"
          aria-label="Back to products"
          title="Back to products"
          onClick={() => router.push(lastListPath())}
          className="-ml-3 grid size-11 place-items-center text-dust hover:text-chalk"
        >
          <ArrowLeft size={22} aria-hidden />
        </button>
        <h1 className="display mr-auto text-xl sm:text-3xl">{product ? "Edit product" : "Add product"}</h1>
        <button type="submit" aria-disabled={!!busy} className={clsx(YELLOW_BUTTON, "min-w-28")}>
          {busy || "Save"}
        </button>
      </div>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        {/* On wide screens the sizes and stock stand beside the rest, so no field gets too long to read. */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 2xl:grid-cols-[repeat(2,minmax(0,1fr))]">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
            <Card title="The product">
              <div>
                <label htmlFor="product-name" className={LABEL}>
                  Name
                </label>
                <input {...field("name")} required maxLength={120} placeholder="Such as Leather bar grips" className={FIELD} />
                <Problem id="product-name" errors={errors} />
              </div>
              <div>
                <label htmlFor="product-description" className={LABEL}>
                  Description
                </label>
                <textarea {...field("description")} rows={6} maxLength={5000} className={AREA} />
              </div>
            </Card>

            <Card title="Photos">
              <PhotoPicker photos={draft.photos} onChange={(photos) => set({ photos })} />
            </Card>

            <Card title="Material and measurements">
              <div>
                <label htmlFor="product-material" className={LABEL}>
                  Material
                </label>
                <input {...field("material")} maxLength={200} placeholder="Such as 80% nylon, 20% elastane" className={FIELD} />
              </div>
              <div>
                <label htmlFor="product-care" className={LABEL}>
                  Care
                </label>
                <textarea
                  {...field("care")}
                  rows={3}
                  maxLength={1000}
                  placeholder="Such as hand wash cold, do not tumble dry"
                  className={AREA}
                />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
                {(
                  [
                    ["lengthCm", "Length (cm)"],
                    ["widthCm", "Width (cm)"],
                    ["heightCm", "Height (cm)"],
                    ["weightKg", "Weight (kg)"],
                    ["maxUserKg", "Max user weight (kg)"],
                  ] as const
                ).map(([name, label]) => (
                  <div key={name} className="flex flex-col justify-end">
                    <label htmlFor={`product-${name}`} className={LABEL}>
                      {label}
                    </label>
                    <input {...field(name)} inputMode="decimal" maxLength={8} className={FIELD} />
                    <Problem id={`product-${name}`} errors={errors} />
                  </div>
                ))}
              </div>
              <Switch
                id="product-fig"
                label="FIG certified"
                hint="Approved by the International Gymnastics Federation for competitions."
                checked={draft.figCertified}
                onChange={(e) => set({ figCertified: e.target.checked })}
              />
            </Card>
          </div>
          <Card title="Sizes, colors and stock">
            <SizePicker sizes={draft.sizes} onChange={(sizes) => sizes.length !== draft.sizes.length && set({ sizes })} />
            <ColorPicker colors={draft.colors} onChange={(colors) => set({ colors })} />
            <VariantTable
              sizes={draft.sizes}
              colors={draft.colors}
              cells={draft.cells}
              price={draft.price}
              errors={errors}
              onChange={(cells) => set({ cells })}
            />
            <div>
              <label htmlFor="product-sizeGuide" className={LABEL}>
                Size guide
              </label>
              <textarea
                {...field("sizeGuide")}
                rows={4}
                maxLength={2000}
                placeholder="How to measure, and which size fits. For grips, the hand length. For leotards, chest, waist and torso."
                className={AREA}
              />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <Card title="Selling">
            <div>
              <label htmlFor="product-category" className={LABEL}>
                Category
              </label>
              <Select
                id="product-category"
                value={draft.category}
                aria-invalid={!!errors["product-category"]}
                aria-describedby={errors["product-category"] ? "product-category-error" : undefined}
                onChange={(e) => set({ category: e.target.value })}
              >
                <option value="" disabled>
                  {categories.length ? "Choose a category" : "Add a category first"}
                </option>
                <CategoryOptions categories={categories} />
              </Select>
              <Problem id="product-category" errors={errors} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="product-price" className={LABEL}>
                  Price ($)
                </label>
                <input {...field("price")} required inputMode="decimal" maxLength={10} placeholder="0.00" className={FIELD} />
              </div>
              <div>
                <label htmlFor="product-sold" className={LABEL}>
                  Sold as
                </label>
                <Select id="product-sold" value={draft.soldAs} onChange={(e) => set({ soldAs: e.target.value })}>
                  {SOLD_AS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="col-span-2 -mt-2 empty:hidden">
                <Problem id="product-price" errors={errors} />
              </div>
            </div>
            <Switch
              id="product-visible"
              label="Show in store"
              checked={draft.visible}
              onChange={(e) => set({ visible: e.target.checked })}
            />
            <Switch
              id="product-featured"
              label="Featured"
              hint="Marks it for the home page."
              checked={draft.featured}
              onChange={(e) => set({ featured: e.target.checked })}
            />
          </Card>

          <Card title="Gymnastics">
            <Chips label="Made for" options={AUDIENCES} value={draft.audiences} onChange={(audiences) => set({ audiences })} />
            <Chips label="Level" options={LEVELS} value={draft.levels} onChange={(levels) => set({ levels })} />
            <Chips label="Used on" options={APPARATUS} value={draft.apparatus} onChange={(apparatus) => set({ apparatus })} />
          </Card>

          <Card title="Codes">
            <div>
              <label htmlFor="product-code" className={LABEL}>
                Product code
              </label>
              <input {...field("code")} maxLength={40} spellCheck={false} placeholder="Such as GRIP-01" className={FIELD} />
            </div>
            <div>
              <label htmlFor="product-slug" className={LABEL}>
                Web address
              </label>
              <input {...field("slug")} maxLength={140} autoCapitalize="none" spellCheck={false} className={FIELD} />
              <p className={HINT}>
                {product ? "Changing it breaks links people have already shared." : "Leave empty to make it from the name."}
              </p>
            </div>
          </Card>
        </div>
      </div>

      <button type="button" onClick={() => router.push(lastListPath())} className={clsx(LINE_BUTTON, "mt-6")}>
        Cancel
      </button>
    </form>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-night-line bg-night-side p-5 md:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6">{children}</div>
    </section>
  );
}

function Problem({ id, errors }: { id: string; errors: Errors }) {
  if (!errors[id]) return null;
  return (
    <p id={`${id}-error`} className="mt-2 text-[15px] font-medium text-flare">
      {errors[id]}
    </p>
  );
}
