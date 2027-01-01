import { api } from "./api";

/**
 * Makes the store show a change from the dashboard at once. The change itself is already saved,
 * so a failure here is no reason to alarm the admin: the store then catches up within 5 minutes.
 */
export async function refreshStore() {
  try {
    await api.post("/admin/refresh-store", undefined, { baseURL: "" });
  } catch (error) {
    console.warn("The store will show this change within 5 minutes:", error);
  }
}
