import { api } from "./api";
import { refreshStore } from "./refresh-store";

/** What everyone may know. */
export type StoreSettings = {
  /** With its country code, such as "+96171262186". */
  whatsapp: string;
  ordersOpen: boolean;
  closedMessage: string;
  /** In US cents. 0: no minimum. */
  minOrder: number;
};

export type SettingsInput = StoreSettings & { emailOnConfirm: boolean; emailOnCancel: boolean };
export type AdminSettings = SettingsInput & { changedAt: string | null };

export type SettingsPage = {
  settings: AdminSettings;
  /** The store's Gmail address from the server's .env. null: it isn't filled in yet. */
  emailAddress: string | null;
  /** Why the last order email failed. */
  emailProblem: { text: string; at: string } | null;
};

export const settingsApi = {
  save: async (input: SettingsInput) => {
    const { data } = await api.put<{ settings: AdminSettings }>("/admin/settings", input);
    await refreshStore();
    return data.settings;
  },
  testEmail: async () => {
    await api.post("/admin/settings/test-email");
  },
};
