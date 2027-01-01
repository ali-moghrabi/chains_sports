import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/store/buy-box";
import { Gallery } from "@/components/store/gallery";
import { Rise } from "@/components/store/motion";
import { ProductDetails } from "@/components/store/product-details";
import { ProductGrid } from "@/components/store/product-grid";
import { getProduct, options, type StoreProduct } from "@/lib/store-api";

type Props = { params: Promise<{ slug: string }> };

/** Each product's page is made at its first visit and then kept, so a build never needs the backend. */
export const generateStaticParams = () => [];

async function load({ params }: Props) {
  return (await getProduct((await params).slug)) ?? notFound();
}

const summary = ({ name, description }: StoreProduct) => {
  const text = description.replace(/\s+/g, " ");
  if (!text) return `${name} from Chains Sports, delivered to all of Lebanon. Pay cash on delivery.`;
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { product } = await load(props);
  const description = summary(product);
  return {
    title: product.name,
    description,
    // How a shared link looks on WhatsApp and Instagram.
    openGraph: { title: product.name, description, siteName: "Chains Sports", images: product.photos.slice(0, 1) },
  };
}

export default async function ProductPage(props: Props) {
  const { product, related } = await load(props);
  const { slug, name, category, photos, isNew, figCertified } = product;
  const trail = [{ name: "Shop", slug: "" }, ...(category.parent ? [category.parent] : []), category];

  return (
    // The key starts the choices and photos afresh when a suggested product opens.
    <div key={slug} className="pt-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: searchData(product) }} />

      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,min(58%,100svh-2rem))_minmax(24rem,1fr)] lg:gap-x-12 lg:px-8 lg:pt-8 xl:gap-x-16">
        <div>
          <Gallery slug={slug} name={name} photos={photos} />
        </div>

        <div className="px-5 pt-6 md:px-8 lg:row-span-2 lg:px-0 lg:pt-0">
          <div className="lg:sticky lg:top-24">
            <nav aria-label="You are here" className="-my-2 flex flex-wrap items-center text-sm text-steel">
              {trail.map((step, i) => (
                <span key={step.slug} className="flex items-center">
                  {i > 0 && (
                    <span aria-hidden className="px-2">
                      /
                    </span>
                  )}
                  <Link
                    href={step.slug ? `/shop/${step.slug}` : "/shop"}
                    className="py-2 hover:text-ink hover:underline focus-visible:outline-ink"
                  >
                    {step.name}
                  </Link>
                </span>
              ))}
            </nav>
            <Rise>
              <h1 className="display mt-3 text-[clamp(1.9rem,3.2vw,3.25rem)] leading-none text-balance wrap-break-word">{name}</h1>
              {(isNew || figCertified) && (
                <p className="mt-4 flex gap-2 text-[13px] font-semibold">
                  {isNew && <span className="bg-brand px-2.5 py-1">New</span>}
                  {figCertified && <span className="bg-ink px-2.5 py-1 text-white">FIG certified</span>}
                </p>
              )}
            </Rise>
            <BuyBox product={options(product)} bar />
          </div>
        </div>

        <Rise className="px-5 pt-10 md:px-8 lg:px-0 lg:pt-12">
          <ProductDetails product={product} />
        </Rise>
      </div>

      {related.length > 0 && (
        <section className="px-5 pt-16 pb-20 md:px-8 md:pt-24">
          <h2 className="display mb-8 text-3xl md:mb-10 md:text-5xl">More like this</h2>
          <ProductGrid products={related} row />
        </section>
      )}
      {/* Room for the order bar that phones show at the bottom. */}
      <div className="h-20 lg:hidden" />
    </div>
  );
}

/** Tells Google the price and whether it's in stock, for the search results. */
function searchData({ name, description, code, photos, variants }: StoreProduct): string {
  const prices = variants.map(({ price }) => price / 100);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: description || undefined,
    sku: code ?? undefined,
    image: photos,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      availability: `https://schema.org/${variants.some(({ available }) => available) ? "InStock" : "OutOfStock"}`,
    },
  };
  // Without this, a "</script>" typed in a description would end the script and run as part of the page.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
