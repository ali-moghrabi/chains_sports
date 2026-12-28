import { Hero } from "@/components/hero";

export default function HomePage() {
  return (
    <>
      <Hero />
      {/* Placeholder until the next home page section is built. */}
      <section id="next" className="grid min-h-[70svh] place-items-center px-5 text-center">
        <p className="max-w-sm text-steel">The next home page section goes here.</p>
      </section>
    </>
  );
}
