import { Navbar } from "@/components/navbar";
import { CartArea } from "@/components/store/cart/cart-area";
import { StoreMotion } from "@/components/store/motion";
import { RateProvider } from "@/components/store/rate-provider";
import { StoreSettingsProvider } from "@/components/store/settings-provider";
import { StoreArea } from "@/components/store/store-area";
import { getLbpRate, getStoreSettings } from "@/lib/store-api";

/** The main store layout: every page in (root) gets the navbar. */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [rate, settings] = await Promise.all([getLbpRate(), getStoreSettings()]);
  return (
    <RateProvider rate={rate}>
      <StoreSettingsProvider settings={settings}>
        <Navbar />
        <StoreMotion>
          <main>
            <StoreArea>{children}</StoreArea>
          </main>
          <CartArea />
        </StoreMotion>
      </StoreSettingsProvider>
    </RateProvider>
  );
}
