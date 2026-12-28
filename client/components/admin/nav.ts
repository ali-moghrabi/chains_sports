import {
  BadgePercent,
  Banknote,
  House,
  Image,
  Layers,
  type LucideIcon,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-react";

/** Remembers the narrow sidebar, so the server draws it that way from the start. */
export const SIDEBAR_COOKIE = "admin_sidebar";

export type AdminLink = { label: string; href: string; icon: LucideIcon };

/** Every page of the dashboard, in sidebar order. */
export const ADMIN_NAV: { title?: string; links: AdminLink[] }[] = [
  { links: [{ label: "Overview", href: "/admin", icon: House }] },
  {
    title: "Selling",
    links: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
      { label: "Customers", href: "/admin/customers", icon: Users },
    ],
  },
  {
    title: "Catalog",
    links: [
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Categories", href: "/admin/categories", icon: Layers },
      { label: "Promotions", href: "/admin/promotions", icon: BadgePercent },
    ],
  },
  {
    title: "Store",
    links: [
      { label: "Home banner", href: "/admin/banner", icon: Image },
      { label: "Delivery areas", href: "/admin/delivery", icon: MapPin },
      { label: "Currency", href: "/admin/currency", icon: Banknote },
      { label: "Admins", href: "/admin/admins", icon: ShieldCheck },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export const ADMIN_LINKS = ADMIN_NAV.flatMap((group) => group.links);
