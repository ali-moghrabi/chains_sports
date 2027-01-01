"use client";

import { createContext, use, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { StoreSettings } from "@/lib/settings-api";

/** What shoppers read while ordering is paused and the admin wrote nothing. */
export const CLOSED = "We’re not taking orders at the moment. Please try again later.";

const SettingsContext = createContext<StoreSettings | undefined>(undefined);

/** undefined while nobody knows them. The backend checks every order against them anyway. */
export const useStoreSettings = () => use(SettingsContext);

/** `settings` come with the page. When the backend didn't answer in time, the browser asks. */
export function StoreSettingsProvider({ settings, children }: { settings: StoreSettings | undefined; children: React.ReactNode }) {
  const [asked, setAsked] = useState<StoreSettings>();
  useEffect(() => {
    if (settings) return;
    api.get<StoreSettings>("/settings").then(
      ({ data }) => setAsked(data),
      () => {},
    );
  }, [settings]);
  return <SettingsContext value={settings ?? asked}>{children}</SettingsContext>;
}
