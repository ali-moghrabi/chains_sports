import clsx from "clsx";
import { Bone, Skeleton, times } from "../skeleton";
import { LIST_GRID } from "./products/list-grid";

const TITLE = "display text-3xl md:text-4xl";
const CARD = "border border-night-line bg-night-side";

/** The same sizes as the cards in products/product-list.tsx. */
export const ProductListSkeleton = ({ count }: { count: number }) => (
  <Skeleton label="Loading products" className={LIST_GRID}>
    {times(count, (i) => (
      <div key={i} className={CARD}>
        <Bone className="aspect-square" />
        <div className="p-3 sm:p-4">
          <Bone className="mt-1 h-3.5 w-1/3" />
          <Bone className="mt-3 h-5 w-4/5" />
          <Bone className="mt-4 h-4 w-1/2" />
          <div className="mt-6 mb-1 flex items-center justify-between">
            <Bone className="h-6 w-20" />
            <Bone className="h-4 w-14" />
          </div>
        </div>
      </div>
    ))}
  </Skeleton>
);

/** The whole Products page, while it opens. */
export const ProductsSkeleton = () => (
  <>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className={TITLE}>Products</h1>
      <Bone className="h-11 w-38" />
    </div>
    <div className="mt-8 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
      <Bone className="h-13" />
      <Bone className="h-13" />
    </div>
    <Bone className="mt-6 mb-4 h-14" />
    <ProductListSkeleton count={10} />
  </>
);

/** Rows of categories. `subs` holds how many subcategories each main category has. */
export const CategoryListSkeleton = ({ subs, className }: { subs: number[]; className?: string }) => (
  <Skeleton label="Loading categories" className={clsx("grid grid-cols-[minmax(0,1fr)] content-start gap-3", className)}>
    {subs.map((count, i) => (
      <div key={i} className={clsx(CARD, "divide-y divide-night-line")}>
        {times(count + 1, (row) => (
          <div key={row} className={clsx("flex min-h-16 items-center gap-4 pr-4 pl-4 sm:pl-13", row > 0 && "pl-8 sm:pl-22")}>
            <div className="flex-1">
              <Bone className={row ? "h-4 w-28" : "h-5 w-36"} />
              <Bone className="mt-2 h-3 w-20" />
            </div>
            <Bone className="h-6 w-28 sm:w-36" />
          </div>
        ))}
        <div className="flex h-11 items-center pl-4 sm:pl-13">
          <Bone className="h-3.5 w-32" />
        </div>
      </div>
    ))}
  </Skeleton>
);

/** The whole Categories page, while it opens. */
export const CategoriesSkeleton = () => (
  <>
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className={TITLE}>Categories</h1>
      <Bone className="h-11 w-41" />
    </div>
    <CategoryListSkeleton subs={[2, 1, 0, 0]} />
  </>
);

/** The rows of orders/order-manager.tsx. */
export const OrderListSkeleton = ({ count }: { count: number }) => (
  <Skeleton label="Loading orders" className="grid gap-3">
    {times(count, (i) => (
      <div key={i} className={clsx(CARD, "flex items-center justify-between gap-6 p-4 sm:p-5")}>
        <div className="flex-1">
          <Bone className="h-6 w-40" />
          <Bone className="mt-2 h-4 w-32" />
        </div>
        <Bone className="h-7 w-40 max-lg:hidden" />
        <Bone className="h-6 w-20" />
      </div>
    ))}
  </Skeleton>
);

/** The whole Orders page, while it opens. */
export const OrdersSkeleton = () => (
  <>
    <h1 className={TITLE}>Orders</h1>
    <Bone className="mt-8 h-13 max-w-xl" />
    <div className="mt-6 mb-6 flex gap-2 overflow-hidden">
      {times(6, (i) => (
        <Bone key={i} className="h-11 w-36 shrink-0" />
      ))}
    </div>
    <OrderListSkeleton count={5} />
  </>
);

/** One order, with the columns of orders/order-detail.tsx. */
export const OrderSkeleton = () => (
  <Skeleton label="Loading order">
    <Bone className="h-5 w-20" />
    <Bone className="mt-6 h-9 w-64" />
    <div className="mt-8 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="grid gap-5 max-xl:order-2 2xl:grid-cols-2">
        <FormCard fields={["h-16", "h-16"]} />
        <FormCard fields={["h-24", "h-11"]} />
      </div>
      <FormCard fields={["h-13", "h-28", "h-12"]} />
    </div>
  </Skeleton>
);

/** The whole Currency page, while it opens. */
export const CurrencySkeleton = () => (
  <>
    <h1 className={TITLE}>Currency</h1>
    <Skeleton label="Loading the form" className="mt-8 grid gap-5 lg:grid-cols-2">
      <FormCard fields={["h-11", "h-13", "h-12"]} />
      <FormCard fields={["h-8", "h-8", "h-8"]} />
    </Skeleton>
  </>
);

/** The whole Settings page, with the cards of settings/settings-form.tsx. */
export const SettingsSkeleton = () => (
  <>
    <div className="-mx-5 -mt-8 flex items-center justify-between border-b border-night-line px-5 py-4 md:-mx-10 md:-mt-10 md:px-10">
      <h1 className="display text-xl sm:text-3xl">Settings</h1>
      <Bone className="h-11 w-28" />
    </div>
    <Skeleton label="Loading the settings" className="mt-6 grid items-start gap-5 xl:grid-cols-2">
      <div className="grid gap-5">
        <FormCard fields={["h-13"]} />
        <FormCard fields={["h-11", "h-13"]} />
      </div>
      <FormCard fields={["h-11", "h-11", "h-11"]} />
    </Skeleton>
  </>
);

/** The add and edit pages, with the same columns and cards as products/product-form.tsx. */
export const ProductFormSkeleton = ({ title }: { title: string }) => (
  <>
    <div className="-mx-5 -mt-8 flex items-center gap-3 border-b border-night-line px-5 py-4 md:-mx-10 md:-mt-10 md:px-10">
      <Bone className="mr-2 size-6" />
      <h1 className="display mr-auto text-xl sm:text-3xl">{title}</h1>
      <Bone className="h-11 w-28" />
    </div>
    <Skeleton label="Loading the form" className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 2xl:grid-cols-[repeat(2,minmax(0,1fr))]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <FormCard fields={["h-13", "h-40"]} />
          <FormCard fields={["h-36"]} />
        </div>
        <FormCard fields={["h-13", "h-13", "h-13", "h-28"]} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <FormCard fields={["h-13", "h-13", "h-7"]} />
        <FormCard fields={["h-11", "h-11", "h-24"]} />
      </div>
    </Skeleton>
  </>
);

const FormCard = ({ fields }: { fields: string[] }) => (
  <div className={clsx(CARD, "p-5 md:p-6")}>
    <Bone className="h-6 w-32" />
    {fields.map((height, i) => (
      <div key={i} className="mt-6">
        <Bone className="mb-2.5 h-4 w-24" />
        <Bone className={height} />
      </div>
    ))}
  </div>
);
