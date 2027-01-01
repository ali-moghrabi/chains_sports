import { REGIONS } from "@/lib/regions";
import { Rise } from "./motion";
import { Steps } from "./steps";

/** Tells everyone on the home page that the shop delivers to the whole country, and how the price is agreed. */
export const DeliveryBand = () => (
  <section aria-labelledby="delivery-title" className="overflow-hidden bg-brand">
    <div className="grid gap-10 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
      <Rise>
        <h2 id="delivery-title" className="display text-[clamp(2.5rem,6.4vw,6.25rem)]">
          We deliver to all of Lebanon
        </h2>
        <p className="mt-6 max-w-lg text-lg font-medium">
          From Akkar to Nabatieh, to your door. The delivery price depends on the weight and your area, so we work it out for
          each order.
        </p>
      </Rise>
      <Rise order={1} className="self-end">
        <Steps />
      </Rise>
    </div>
    <ul aria-label="Regions we deliver to" className="flex flex-wrap gap-x-7 gap-y-2 border-t-2 border-ink px-5 py-5 font-semibold md:justify-between md:px-8">
      {REGIONS.map((region) => (
        <li key={region}>{region}</li>
      ))}
    </ul>
  </section>
);
