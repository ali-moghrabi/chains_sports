import { api } from "./api";

export const adminApi = {
  /** Trades the setup code for the key that goes into the authenticator app. */
  startSetup: async (setupCode: string) =>
    (await api.post<{ secret: string; uri: string }>("/admin/mfa/setup", { setupCode })).data,
  finishSetup: async (setupCode: string, code: string) => {
    await api.post("/admin/mfa/setup/finish", { setupCode, code });
  },
  unlock: async (code: string) => {
    await api.post("/admin/unlock", { code });
  },
  lock: async () => {
    await api.post("/admin/lock");
  },
};
