import { MOST_LINES } from "@/lib/cart-limit";
import { getProduct, options } from "@/lib/store-api";

/**
 * Prices, stock and choices of the products asked for, such as /api/cart?product=hand-grips&product=leotard.
 * It answers from the product pages' own kept data, so it rarely wakes the backend. A product that is
 * not in the answer is no longer in the store. All other /api addresses go to the backend.
 */
export async function GET(request: Request) {
  const slugs = [...new Set(new URL(request.url).searchParams.getAll("product"))];
  if (slugs.length > MOST_LINES || !slugs.every((slug) => /^[a-z0-9-]{1,160}$/.test(slug))) {
    return Response.json({ message: "That isn’t a valid cart" }, { status: 400 });
  }
  try {
    const found = await Promise.all(slugs.map(getProduct));
    return Response.json(
      { products: found.flatMap((answer) => (answer ? [options(answer.product)] : [])) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Cart check failed:", error);
    return Response.json({ message: "The store can't be reached right now" }, { status: 503 });
  }
}
