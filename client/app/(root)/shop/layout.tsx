import { Suspense } from "react";
import { ShopHeader } from "@/components/store/shop-header";
import { ShopHeaderSkeleton } from "@/components/store/skeletons";
import { ShopArea } from "@/components/store/store-area";
import { getCategories } from "@/lib/store-api";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<ShopHeaderSkeleton />}>
        <Header />
      </Suspense>
      <div className="px-5 pt-6 pb-20 md:px-8 md:pt-7 md:pb-28">
        <ShopArea>{children}</ShopArea>
      </div>
    </>
  );
}

const Header = async () => <ShopHeader categories={await getCategories()} />;
