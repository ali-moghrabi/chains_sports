import { api } from "./api";

export type User = { id: string; name: string; email: string; role: "customer" | "admin" };

export const authApi = {
  me: async () => (await api.get<{ user: User | null }>("/auth/me")).data,
  login: async (input: { email: string; password: string; remember: boolean }) =>
    (await api.post<{ user: User }>("/auth/login", input)).data,
  signup: async (input: { name: string; email: string; password: string }) =>
    (await api.post<{ user: User }>("/auth/signup", input)).data,
  logout: async () => {
    await api.post("/auth/logout");
  },
};
