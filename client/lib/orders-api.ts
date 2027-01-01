import { api } from "./api";

/** The same words as in the backend's order.schema.ts, which explains them. */
export type OrderStatus = "pending" | "quoted" | "confirmed" | "delivered" | "cancelled";

export type Contact = { name: string; phone: string; region: string; city: string; address: string; note: string };

/** Prices are in US cents. */
export type OrderItem = {
  slug: string;
  name: string;
  size: string | null;
  color: string | null;
  photo: string | null;
  soldAs: string;
  price: number;
  quantity: number;
};

/** An order as its customer sees it. */
export type Order = {
  number: string;
  status: OrderStatus;
  /** Sent back with every answer, so nobody agrees to something they haven't seen. */
  version: number;
  placedAt: string;
  items: OrderItem[];
  subtotal: number;
  /** null until the shop has set it. */
  delivery: number | null;
  total: number | null;
  /** The LBP rate of this order. It doesn't follow the store's rate. */
  lbpRate: number | null;
  /** null when the backend can't read it any more. */
  contact: Contact | null;
  cancelReason: string;
  cancelledBy: "customer" | "store" | null;
};

export type MyOrders = {
  orders: (Pick<Order, "number" | "status" | "placedAt" | "subtotal" | "delivery" | "lbpRate"> & {
    items: Pick<OrderItem, "name" | "photo" | "quantity">[];
  })[];
  total: number;
  page: number;
  pages: number;
};

export type AdminOrder = Omit<Order, "items"> & {
  items: (OrderItem & { weightKg: number | null })[];
  account: { name: string; email: string } | null;
  history: { status: OrderStatus; at: string; side: "customer" | "store"; delivery: number | null }[];
  /** false: someone changed this order directly in the database. */
  intact: boolean;
};

export type OrderRow = {
  number: string;
  status: OrderStatus;
  placedAt: string;
  name: string | null;
  place: string | null;
  photos: string[];
  count: number;
  subtotal: number;
  delivery: number | null;
  lbpRate: number | null;
};

export type OrderPage = {
  orders: OrderRow[];
  waiting: { pending: number; quoted: number };
  total: number;
  page: number;
  pages: number;
};

export type NewOrder = Contact & {
  requestId: string;
  items: Pick<OrderItem, "slug" | "size" | "color" | "quantity" | "price">[];
};

const answer = async <T>(path: string, body: object) => (await api.post<{ order: T }>(path, body)).data.order;

export const ordersApi = {
  place: (input: NewOrder) => answer<Order>("/orders", input),
  get: async (number: string) => (await api.get<{ order: Order }>(`/orders/${number}`)).data.order,
  confirm: (number: string, version: number) => answer<Order>(`/orders/${number}/confirm`, { version }),
  cancel: (number: string, version: number) => answer<Order>(`/orders/${number}/cancel`, { version }),
  waiting: async () => (await api.get<{ waiting: number }>("/orders/waiting")).data.waiting,
};

export const adminOrdersApi = {
  list: async (params: string, signal: AbortSignal) =>
    (await api.get<OrderPage>(`/admin/orders?${params}`, { signal })).data,
  get: async (number: string) => (await api.get<{ order: AdminOrder }>(`/admin/orders/${number}`)).data.order,
  quote: (number: string, version: number, delivery: number) =>
    answer<AdminOrder>(`/admin/orders/${number}/quote`, { version, delivery }),
  deliver: (number: string, version: number) => answer<AdminOrder>(`/admin/orders/${number}/deliver`, { version }),
  cancel: (number: string, version: number, reason: string) =>
    answer<AdminOrder>(`/admin/orders/${number}/cancel`, { version, reason }),
};

// The same time zone on the server and in every browser, so the page never changes as it wakes up.
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Beirut" });
const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Beirut",
});
export const formatDate = (value: string) => date.format(new Date(value));
export const formatDateTime = (value: string) => dateTime.format(new Date(value));
