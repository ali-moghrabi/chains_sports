import { api } from "./api";

/** As the dashboard sees it. `parent` is null for a main category. The list comes in store order. */
export type Category = { id: string; name: string; slug: string; parent: string | null; visible: boolean };

/** The backend makes `slug` from the name when it is empty. */
export type CategoryInput = Omit<Category, "id">;

const PATH = "/admin/categories";

export const categoriesApi = {
  list: async () => (await api.get<{ categories: Category[] }>(PATH)).data.categories,
  create: async (input: CategoryInput) => (await api.post<{ category: Category }>(PATH, input)).data.category,
  update: async (id: string, input: CategoryInput) =>
    (await api.put<{ category: Category }>(`${PATH}/${id}`, input)).data.category,
  remove: async (id: string) => {
    await api.delete(`${PATH}/${id}`);
  },
  order: async (parent: string | null, ids: string[]) => {
    await api.put(`${PATH}/order`, { parent, ids });
  },
};
