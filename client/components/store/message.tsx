/** A full page that says one thing, such as "not found", with a way out below it. */
export function Message({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="grid min-h-svh place-content-center justify-items-center px-5 pt-16 text-center">
      <h1 className="display text-4xl text-balance md:text-6xl">{title}</h1>
      <p className="mt-5 max-w-md text-lg text-steel">{text}</p>
      <div className="mt-8">{children}</div>
    </section>
  );
}
