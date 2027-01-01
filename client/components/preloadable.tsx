"use client";

import { type ComponentType, lazy, useState } from "react";

/**
 * A component whose code is a file of its own. Call `load` early, and it then shows at once. With
 * React's lazy() alone, the skeleton would show for 300 ms even when the code is already there.
 * Needs a <Suspense> around it for when the code is not there yet.
 */
export function preloadable<Props extends object>(file: () => Promise<{ default: ComponentType<Props> }>) {
  let ready: ComponentType<Props> | undefined;
  const get = async () => {
    const found = await file();
    ready = found.default;
    return found;
  };
  // Without the .catch, a lost connection here would take the whole page down.
  const Later = lazy(() => get().catch(() => ({ default: Failed }))) as unknown as ComponentType<Props>;
  function Preloadable(props: Props) {
    // Chosen once, so it doesn't start over when the code arrives.
    const [Part] = useState(() => ready ?? Later);
    return <Part {...props} />;
  }
  /** If this fails, showing the part downloads it again. */
  const load = () => void get().catch(() => {});
  return [Preloadable, load] as const;
}

const Failed = () => (
  <div role="alert" className="mt-8">
    <p className="font-medium">This didn’t load. Check your connection and try again.</p>
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="mt-4 h-12 bg-brand px-8 font-semibold focus-visible:outline-ink"
    >
      Reload the page
    </button>
  </div>
);
