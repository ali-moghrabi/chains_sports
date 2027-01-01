"use client";

import clsx from "clsx";
import { Menu, Search, UserRound } from "lucide-react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useWaitingOrders } from "@/lib/waiting-orders";
import { useAuth } from "./auth/auth-provider";
import { AccountPanel } from "./auth/account-panel";
import { Avatar } from "./auth/avatar";
import { Panel } from "./panel";
import { CartButton } from "./store/cart/cart-button";

// "New in", "Sale" and "About" are placeholders until those pages exist.
const LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "New in", href: "/#next" },
  { label: "Sale", href: "/#next" },
  { label: "About", href: "/#next" },
];

type OpenPanel = "menu" | "search" | "account" | null;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [panel, setPanel] = useState<OpenPanel>(null);
  const { user } = useAuth();
  const waiting = useWaitingOrders(!!user);
  const more = waiting ? ", an order needs your confirmation" : "";
  const [searched, setSearched] = useState("");
  const { scrollY } = useScroll();
  // See-through only over the home page's photo, before scrolling.
  const solid = usePathname() !== "/" || scrolled;

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 40));

  const close = () => setPanel(null);

  return (
    <>
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={clsx(
          "site-header fixed inset-x-0 top-0 z-40 text-white transition-colors duration-300",
          solid && "bg-ink",
        )}
      >
        <div
          className={clsx(
            "grid grid-cols-[1fr_auto_1fr] items-center px-4 transition-[height] duration-300 md:px-8",
            solid ? "h-16" : "h-16 md:h-20",
          )}
        >
          <nav aria-label="Main" className="hidden gap-4 md:flex lg:gap-8">
            {LINKS.map((link) => (
              <Link key={link.label} href={link.href} className="group relative py-2 text-[15px] font-semibold">
                {link.label}
                <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-brand transition-transform duration-300 ease-out-strong group-hover:scale-x-100 group-focus-visible:scale-x-100" />
              </Link>
            ))}
          </nav>
          <div className="-ml-3 md:hidden">
            <IconButton label={`Open menu${more}`} onClick={() => setPanel("menu")}>
              <Menu size={24} />
              {waiting > 0 && <Dot className="sm:hidden" />}
            </IconButton>
          </div>

          <Link href="/" aria-label="Chains Sports, home" className="display text-base whitespace-nowrap sm:text-xl md:text-2xl">
            Chains<span className="text-brand"> Sports</span>
          </Link>

          <div className="-mr-3 flex justify-end">
            <IconButton label="Search" onClick={() => setPanel("search")}>
              <Search size={22} />
            </IconButton>
            {user ? (
              <IconButton label={`Account${more}`} onClick={() => setPanel("account")} className="group hidden sm:grid">
                <Avatar name={user.name} />
                {waiting > 0 && <Dot />}
              </IconButton>
            ) : (
              <Link href="/login" aria-label="Log in" className={clsx(ICON, "hidden sm:grid")}>
                <UserRound size={22} />
              </Link>
            )}
            <CartButton className={ICON} />
          </div>
        </div>
      </motion.header>

      <Panel open={panel === "search"} onClose={close} side="top" title="Search" className="px-5 pt-4 pb-10 md:px-8">
        <form
          role="search"
          className="mx-auto mt-4 w-full max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            setSearched(String(new FormData(e.currentTarget).get("q") ?? "").trim());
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
            <button type="submit" className="h-11 shrink-0 bg-brand px-5 text-[15px] font-semibold focus-visible:outline-ink">
              Search
            </button>
          </div>
          <p role="status" className="mt-4 min-h-6 text-steel">
            {searched && `No products to search yet for “${searched}”.`}
          </p>
        </form>
      </Panel>

      <AccountPanel open={panel === "account"} onClose={close} waiting={waiting} />

      <Panel open={panel === "menu"} onClose={close} side="left" title="Menu" className="p-5">
        <nav aria-label="Phone menu" className="mt-6 flex flex-col">
          {LINKS.map((link) => (
            <Link key={link.label} href={link.href} onClick={close} className="display border-b border-black/10 py-5 text-2xl">
              {link.label}
            </Link>
          ))}
        </nav>
        {user ? (
          <button
            type="button"
            onClick={() => setPanel("account")}
            className="group mt-auto flex h-12 items-center gap-3 font-semibold sm:hidden"
          >
            <Avatar name={user.name} /> Account
            {waiting > 0 && <span className="text-sm text-signal">Confirm your order</span>}
          </button>
        ) : (
          <Link href="/login" className="mt-auto flex h-12 items-center gap-3 font-semibold sm:hidden">
            <UserRound size={22} /> Log in or sign up
          </Link>
        )}
      </Panel>
    </>
  );
}

const ICON = "relative grid size-11 place-items-center transition-colors hover:text-brand";

/** Something waits for an answer. */
const Dot = ({ className }: { className?: string }) => (
  <span aria-hidden className={clsx("absolute top-1.5 right-1.5 size-3 bg-brand ring-2 ring-ink", className)} />
);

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
