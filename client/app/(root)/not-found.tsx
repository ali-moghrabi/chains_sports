import { PixelButton } from "@/components/pixel-button";
import { Message } from "@/components/store/message";

export default function NotFound() {
  return (
    <Message title="Not here" text="This page doesn’t exist, or the product is no longer in the store.">
      <PixelButton href="/shop" variant="solid">
        See all products
      </PixelButton>
    </Message>
  );
}
