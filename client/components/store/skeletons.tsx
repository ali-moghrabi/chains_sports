import { Bone, Skeleton, times } from "../skeleton";
import { CHECKOUT_GRID, PAGE } from "./page-grid";
import { GRID } from "./product-grid";

/** The same sizes as product-card.tsx. */
export const ProductGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <Skeleton label="Loading products" className={GRID}>
    {times(count, (i) => (
      <div key={i}>
        <Bone className="aspect-square" />
        <Bone className="mt-4 h-3.5 w-1/3 sm:mt-5" />
        <Bone className="mt-2.5 h-5 w-4/5" />
        <Bone className="mt-4 h-6 w-2/5" />
      </div>
    ))}
  </Skeleton>
);

/** The black band of the shop. Its sizes are those of shop-header.tsx. */
export const ShopHeaderSkeleton = () => (
  <div className="bg-ink pt-16 text-white">
    <Skeleton label="Loading categories" className="px-5 pt-14 md:px-8 lg:pt-16">
      <Bone className="h-[clamp(2.375rem,6.65vw,6.175rem)] w-1/2 max-w-md" />
      <Bone className="mt-5 h-5.5 w-72 max-w-full lg:mt-6" />
      <div className="mt-7 flex h-13 items-center gap-8 md:mt-10 lg:mt-12">
        {times(4, (i) => (
          <Bone key={i} className="h-5 w-20 shrink-0" />
        ))}
      </div>
    </Skeleton>
  </div>
);

/** The cart while its code loads: the same rows as cart-content.tsx. */
export const CartSkeleton = () => (
  <Skeleton label="Loading cart" className="flex-1">
    {times(3, (i) => (
      <div key={i} className="flex gap-4 border-b border-black/10 py-5">
        <Bone className="size-24 shrink-0" />
        <div className="flex-1">
          <Bone className="h-5 w-4/5" />
          <Bone className="mt-2.5 h-3.5 w-1/2" />
          <Bone className="mt-5 h-11 w-31" />
        </div>
      </div>
    ))}
  </Skeleton>
);

/** The title of checkout.tsx and the order pages. */
const TitleSkeleton = ({ children }: { children: React.ReactNode }) => (
  <h1 className="display text-[clamp(2.25rem,6vw,4.5rem)]">{children}</h1>
);

export const CheckoutSkeleton = () => (
  <div className={PAGE}>
    <TitleSkeleton>Checkout</TitleSkeleton>
    <Skeleton label="Loading checkout" className={CHECKOUT_GRID}>
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        {times(5, (i) => (
          <div key={i} className={i === 4 ? "sm:col-span-2" : undefined}>
            <Bone className="h-5 w-28" />
            <Bone className={i === 4 ? "mt-2 h-24" : "mt-2 h-13"} />
          </div>
        ))}
      </div>
      <Bone className="h-120" />
    </Skeleton>
  </div>
);

export const OrdersSkeleton = () => (
  <div className={PAGE}>
    <TitleSkeleton>My orders</TitleSkeleton>
    <Skeleton label="Loading orders" className="mt-8 grid gap-4 md:mt-10">
      {times(3, (i) => (
        <Bone key={i} className="h-38" />
      ))}
    </Skeleton>
  </div>
);

export const OrderSkeleton = () => (
  <div className={PAGE}>
    <Skeleton label="Loading order">
      <Bone className="h-5 w-32" />
      <Bone className="mt-6 h-[clamp(2.25rem,6vw,4.5rem)] w-4/5 max-w-2xl" />
      <Bone className="mt-5 h-5 w-3/5 max-w-lg" />
      <Bone className="mt-10 h-16" />
      <div className={CHECKOUT_GRID}>
        <Bone className="h-96" />
        <Bone className="h-96" />
      </div>
    </Skeleton>
  </div>
);

/** The choices of buy-box.tsx, on the product page and in the panel that the + of a card opens. */
export const ChoicesSkeleton = () => (
  <>
    <Bone className="mt-7 h-9 w-1/3" />
    <Bone className="mt-10 h-4 w-20" />
    <div className="mt-4 flex gap-2.5">
      {times(4, (i) => (
        <Bone key={i} className="size-12" />
      ))}
    </div>
    <Bone className="mt-8 h-4 w-20" />
    <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2">
      {times(4, (i) => (
        <Bone key={i} className="h-12" />
      ))}
    </div>
    <div className="mt-8 flex gap-3">
      <Bone className="h-14 w-30 shrink-0" />
      <Bone className="h-14 flex-1" />
    </div>
    <Bone className="mt-3 h-14" />
  </>
);

/** The same columns as the product page. */
export const ProductSkeleton = () => (
  <Skeleton label="Loading product" className="min-h-svh pt-16">
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,min(58%,100svh-2rem))_minmax(24rem,1fr)] lg:gap-x-12 lg:px-8 lg:pt-8 xl:gap-x-16">
      <div className="lg:grid lg:grid-cols-[5rem_minmax(0,1fr)] lg:gap-4">
        <div className="flex flex-col gap-2 max-lg:hidden">
          {times(4, (i) => (
            <Bone key={i} className="aspect-square" />
          ))}
        </div>
        <Bone className="aspect-square" />
      </div>
      <div className="px-5 pt-6 md:px-8 lg:px-0 lg:pt-0">
        <Bone className="mt-1 h-4 w-2/5" />
        <Bone className="mt-5 h-9 w-11/12 lg:h-12" />
        <ChoicesSkeleton />
      </div>
    </div>
  </Skeleton>
);
