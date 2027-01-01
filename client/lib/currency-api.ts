import { api } from "./api";
import { refreshStore } from "./refresh-store";

/** `lbpRate` is how many pounds one dollar is. null: the store shows dollars only. */
export type StoreCurrency = { lbpRate: number | null; changedAt: string | null };

export const currencyApi = {
  save: async (lbpRate: number | null) => {
    const { data } = await api.put<StoreCurrency>("/admin/currency", { lbpRate });
    await refreshStore();
    return data;
  },
};
