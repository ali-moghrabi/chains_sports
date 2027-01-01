"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import { PixelButton } from "@/components/pixel-button";
import { Message } from "@/components/store/message";

/** Shows when a store page can't load, such as when the backend doesn't answer. */
export default function StoreError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);

  return (
    <Message title="We dropped it" text="The store didn’t answer in time. Give it a moment, then try again.">
      <PixelButton
        variant="solid"
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      >
        Try again
      </PixelButton>
    </Message>
  );
}
