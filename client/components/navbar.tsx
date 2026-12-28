"use client";

import clsx from "clsx";
import { Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "./auth/auth-provider";
import { AccountPanel } from "./auth/account-panel";
import { Avatar } from "./auth/avatar";
import { Panel } from "./panel";

const LINKS = [
  { label: "Shop", href: "#next" },
  { label: "New in", href: "#next" },
  { label: "Sale", href: "#next" },
  { label: "About", href: "#next" },
];

type OpenPanel = "menu" | "search" | "account" | "cart" | null;

export function Navbar() {
  const [solid, setSolid] = useState(false);
  const [panel, setPanel] = useState<OpenPanel>(null);
  const { user } = useAuth();
  const [searched, setSearched] = useState("");
  const { scrollY } = useScroll();
  const cartCount = 0;

  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 40));

  const close = () => setPanel(null);

  return (
    <>
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={clsx(
          "fixed inset-x-0 top-0 z-40 text-white transition-colors duration-300",
          solid && "bg-ink",
        )}
      >
        <div
          className={clsx(
            "grid grid-cols-[1fr_auto_1fr] items-center px-4 transition-[height] duration-300 md:px-8",
            solid ? "h-16" : "h-16 md:h-20",
          )}
        >
          <nav aria-label="Main" className="hidden gap-8 md:flex">
            {LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="group relative py-2 text-[15px] font-semibold"
              >
                {link.label}
                <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-brand transition-transform duration-300 ease-out-strong group-hover:scale-x-100 group-focus-visible:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="-ml-3 md:hidden">
            <IconButton label="Open menu" onClick={() => setPanel("menu")}>
              <Menu size={24} />
            </IconButton>
          </div>

          <a
            href="#top"
            aria-label="Chains Sports, home"
            className="display text-base whitespace-nowrap sm:text-xl md:text-2xl"
          >
            Chains<span className="text-brand"> Sports</span>
          </a>

          <div className="-mr-3 flex justify-end">
            <IconButton label="Search" onClick={() => setPanel("search")}>
              <Search size={22} />
            </IconButton>
            {user ? (
              <IconButton
                label="Account"
                onClick={() => setPanel("account")}
                className="group hidden sm:grid"
              >
                <Avatar name={user.name} />
              </IconButton>
            ) : (
              <Link
                href="/login"
                aria-label="Log in"
                className={clsx(ICON, "hidden sm:grid")}
              >
                <UserRound size={22} />
              </Link>
            )}
            <IconButton
              label={cartCount ? `Cart, ${cartCount} items` : "Cart, empty"}
              onClick={() => setPanel("cart")}
            >
              <ShoppingBag size={22} />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-ink">
                  {cartCount}
                </span>
              )}
            </IconButton>
          </div>
        </div>
      </motion.header>

      <Panel
        open={panel === "search"}
        onClose={close}
        side="top"
        title="Search"
        className="px-5 pt-4 pb-10 md:px-8"
      >
        <form
          role="search"
          className="mx-auto mt-4 w-full max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            setSearched(
              String(new FormData(e.currentTarget).get("q") ?? "").trim(),
            );
          }}
        >
          <div className="flex items-center gap-3 border-b-2 border-ink focus-within:border-brand">
            <Search size={24} aria-hidden />
            <input
              id="search"
              name="q"
              type="search"
              autoFocus
              autoComplete="off"
              aria-label="Search products"
              placeholder="Search products"
              className="h-14 w-full bg-transparent text-xl outline-none placeholder:text-steel"
            />
            <button
              type="submit"
              className="h-11 shrink-0 bg-brand px-5 text-[15px] font-semibold focus-visible:outline-ink"
            >
              Search
            </button>
          </div>
          <p role="status" className="mt-4 min-h-6 text-steel">
            {searched && `No products to search yet for “${searched}”.`}
          </p>
        </form>
      </Panel>

      <AccountPanel open={panel === "account"} onClose={close} />

      <Panel
        open={panel === "cart"}
        onClose={close}
        side="right"
        title="Cart"
        className="p-5 md:p-7"
      >
        <div className="grid flex-1 place-content-center justify-items-center gap-2 text-center">
          <ShoppingBag size={40} strokeWidth={1.4} aria-hidden />
          <p className="mt-2 text-lg font-bold">Your cart is empty</p>
          <button
            type="button"
            onClick={close}
            className="mt-4 h-12 bg-brand px-8 font-semibold focus-visible:outline-ink"
          >
            Continue shopping
          </button>
        </div>
      </Panel>

      <Panel
        open={panel === "menu"}
        onClose={close}
        side="left"
        title="Menu"
        className="p-5"
      >
        <nav aria-label="Phone menu" className="mt-6 flex flex-col">
          {LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={close}
              className="display border-b border-black/10 py-5 text-2xl"
            >
              {link.label}
            </a>
          ))}
        </nav>
        {user ? (
          <button
            type="button"
            onClick={() => setPanel("account")}
            className="group mt-auto flex h-12 items-center gap-3 font-semibold sm:hidden"
          >
            <Avatar name={user.name} /> Account
          </button>
        ) : (
          <Link
            href="/login"
            className="mt-auto flex h-12 items-center gap-3 font-semibold sm:hidden"
          >
            <UserRound size={22} /> Log in or sign up
          </Link>
        )}
      </Panel>
    </>
  );
}

const ICON =
  "relative grid size-11 place-items-center transition-colors hover:text-brand";

function IconButton({
  label,
  className,
  ...props
}: { label: string } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      className={clsx(ICON, className)}
      {...props}
    />
  );
}
