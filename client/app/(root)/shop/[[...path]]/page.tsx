import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PixelButton } from "@/components/pixel-button";
import { ProductGrid } from "@/components/store/product-grid";
import { getCategories, getProducts } from "@/lib/store-api";

type Props = { params: Promise<{ path?: string[] }> };

const ALL = "all";
const shopPath = (category: string | null, page: number) =>
  page > 1 ? `/shop/${category ?? ALL}/${page}` : category ? `/shop/${category}` : "/shop";

/** Each address is made at its first visit and then kept, so a build never needs the backend. */
export const generateStaticParams = () => [];

/** /shop, /shop/grips and /shop/grips/2. The pages of all products are /shop/all/2. */
async function load({ params }: Props) {
  const [slug = ALL, number = "1", ...rest] = (await params).path ?? [];
  if (rest.length || !/^[1-9]\d{0,3}$/.test(number)) notFound();
  const category = slug === ALL ? null : slug;
  const [categories, result] = await Promise.all([getCategories(), getProducts(category, Number(number))]);
  if (!result || result.page > result.pages) notFound();
  const name = categories.flatMap((main) => [main, ...main.children]).find((one) => one.slug === category)?.name;
  return { category, name, ...result };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { name, page } = await load(props);
  return {
    title: `${name ?? "Shop"}${page > 1 ? `, page ${page}` : ""}`,
    description: `${name ?? "Gymnastics gear"} from Chains Sports, delivered across Lebanon. Pay cash on delivery.`,
  };
}

export default async function ShopPage(props: Props) {
  const { category, products, total, page, pages } = await load(props);

  return (
    <section aria-labelledby="products">
      <h2 id="products" className="mb-5 text-[15px] leading-6 text-steel">
        {total === 1 ? "1 product" : `${total.toLocaleString("en-US")} products`}
      </h2>
      {products.length ? (
        <ProductGrid products={products} eager={4} />
      ) : (
        <div className="grid justify-items-center gap-6 py-24 text-center">
          <p className="max-w-sm text-lg text-steel">Nothing here yet. New gear is on its way.</p>
          {category && (
            <PixelButton href="/shop" variant="solid">
              See all products
            </PixelButton>
          )}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-14 flex items-center justify-center gap-2 md:mt-20">
          <PageLink href={page > 1 ? shopPath(category, page - 1) : null} label="Previous page">
            <ArrowLeft size={20} />
          </PageLink>
          <p className="min-w-28 text-center font-semibold tabular-nums">
            {page} of {pages}
          </p>
          <PageLink href={page < pages ? shopPath(category, page + 1) : null} label="Next page">
            <ArrowRight size={20} />
          </PageLink>
        </nav>
      )}
    </section>
  );
}

function PageLink({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  if (!href) return <span className="grid size-12 place-items-center border border-black/10 text-black/25">{children}</span>;
  return (
    <Link
      href={href}
      aria-label={label}
      className="grid size-12 place-items-center border border-ink transition-colors hover:border-brand hover:bg-brand focus-visible:outline-ink"
    >
      {children}
    </Link>
  );
}
