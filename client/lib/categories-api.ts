import { api } from "./api";
import { refreshStore } from "./refresh-store";

/** As the dashboard sees it. `parent` is null for a main category. The list comes in store order. */
export type Category = { id: string; name: string; slug: string; parent: string | null; visible: boolean };

/** The backend makes `slug` from the name when it is empty. */
export type CategoryInput = Omit<Category, "id">;

const PATH = "/admin/categories";

export const categoriesApi = {
  list: async () => (await api.get<{ categories: Category[] }>(PATH)).data.categories,
  create: async (input: CategoryInput) => {
    const { category } = (await api.post<{ category: Category }>(PATH, input)).data;
    await refreshStore();
    return category;
  },
  update: async (id: string, input: CategoryInput) => {
    const { category } = (await api.put<{ category: Category }>(`${PATH}/${id}`, input)).data;
    await refreshStore();
    return category;
  },
  remove: async (id: string) => {
    await api.delete(`${PATH}/${id}`);
    await refreshStore();
  },
  order: async (parent: string | null, ids: string[]) => {
    await api.put(`${PATH}/order`, { parent, ids });
    await refreshStore();
  },
};
