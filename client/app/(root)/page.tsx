import { Hero } from "@/components/hero";
import { DeliveryBand } from "@/components/store/delivery-band";

export default function HomePage() {
  return (
    <>
      <Hero />
      <DeliveryBand />
      {/* Placeholder until the next home page section is built. */}
      <section id="next" className="grid min-h-[70svh] place-items-center px-5 text-center">
        <p className="max-w-sm text-steel">The next home page section goes here.</p>
      </section>
    </>
  );
}
