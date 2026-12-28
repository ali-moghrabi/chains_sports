"use client";

import clsx from "clsx";
import { Lock, Menu, PanelLeftClose, PanelLeftOpen, Store } from "lucide-react";
import { LayoutGroup, motion, MotionConfig } from "motion/react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { Avatar } from "../auth/avatar";
import { Panel } from "../panel";
import { ADMIN_NAV, type AdminLink, SIDEBAR_COOKIE } from "./nav";

type Admin = { name: string; email: string };
type Tip = { label: string; top: number; left: number } | null;

const YEAR = 365 * 24 * 60 * 60;
const FOCUS = "focus-visible:outline-offset-[-2px]";
const ROW = "relative flex h-11 w-full items-center gap-3 px-3 text-[15px] font-medium whitespace-nowrap transition-colors";
const QUIET = "text-dust hover:bg-night-lift hover:text-chalk";

/** A fixed column on wide screens, a top bar with a slide-in menu on phones and tablets. */
export function AdminSidebar({ admin, startCollapsed }: { admin: Admin; startCollapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tip, setTip] = useState<Tip>(null);

  const toggle = () => {
    setCollapsed(!collapsed);
    setTip(null);
    document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? "open" : "collapsed"}; path=/admin; max-age=${YEAR}; samesite=lax`;
  };

  // One listener for the whole narrow sidebar: names whichever row is under the pointer or focused.
  const showTip = (e: React.SyntheticEvent) => {
    const row = collapsed && (e.target as Element).closest<HTMLElement>("[data-tip]");
    if (!row) return setTip(null);
    const box = row.getBoundingClientRect();
    setTip({ label: row.dataset.tip!, top: box.top + box.height / 2, left: box.right + 14 });
  };

  return (
    <MotionConfig reducedMotion="user">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-night-line bg-night-side px-3 lg:hidden">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
          className="grid size-11 place-items-center"
        >
          <Menu size={24} />
        </button>
        <Wordmark />
      </header>

      <Panel open={menuOpen} onClose={() => setMenuOpen(false)} side="left" title="Admin menu" dark className="overflow-y-auto p-4">
        <LayoutGroup id="phone">
          <NavLinks className="mt-3 flex-1 pb-3" onPick={() => setMenuOpen(false)} />
        </LayoutGroup>
        <Footer admin={admin} />
      </Panel>

      <aside
        data-collapsed={collapsed}
        onPointerOver={showTip}
        onPointerLeave={() => setTip(null)}
        onFocus={showTip}
        onBlur={() => setTip(null)}
        onKeyDown={(e) => e.key === "Escape" && setTip(null)}
        onScrollCapture={() => setTip(null)}
        className={clsx(
          "group/side sticky top-0 hidden h-svh shrink-0 flex-col overflow-hidden border-r border-night-line bg-night-side px-4 pb-4 lg:flex",
          "transition-[width] duration-300 ease-out-strong motion-reduce:transition-none",
          collapsed ? "w-[77px]" : "w-[272px]",
        )}
      >
        <div className="flex h-20 shrink-0 items-center justify-between">
          {!collapsed && <Wordmark className="px-3" />}
          <button
            type="button"
            aria-label={collapsed ? "Widen sidebar" : "Narrow sidebar"}
            aria-expanded={!collapsed}
            data-tip="Widen sidebar"
            onClick={toggle}
            className={clsx("grid size-11 shrink-0 place-items-center transition-colors", FOCUS, QUIET)}
          >
            {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
        </div>

        <LayoutGroup id="wide">
          <NavLinks className="-mx-4 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-4 [scrollbar-width:thin]" />
        </LayoutGroup>
        <Footer admin={admin} />

        {tip && (
          <span
            aria-hidden
            style={{ top: tip.top, left: tip.left }}
            className="pointer-events-none fixed z-50 -translate-y-1/2 bg-chalk px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-ink"
          >
            {tip.label}
          </span>
        )}
      </aside>
    </MotionConfig>
  );
}

function Wordmark({ className }: { className?: string }) {
  return (
    <Link href="/admin" prefetch={false} aria-label="Chains Sports admin, overview" className={clsx("display py-2 text-lg whitespace-nowrap", className)}>
      Chains<span className="text-brand"> Sports</span>
    </Link>
  );
}

/** Row text. In the narrow sidebar it fades but stays there for screen readers. */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative min-w-0 overflow-hidden transition-opacity duration-200 group-data-[collapsed=true]/side:opacity-0">
      {children}
    </span>
  );
}

function NavLinks({ className, onPick }: { className: string; onPick?: () => void }) {
  const pathname = usePathname();
  const isCurrent = ({ href }: AdminLink) =>
    href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <motion.nav layoutScroll aria-label="Admin" className={className}>
      {ADMIN_NAV.map(({ title, links }) => (
        <div key={title ?? "top"} className="group/part">
          {title && (
            <div className="relative flex h-11 items-end px-3 pb-2 text-[13px] text-dust">
              <Label>
                <span id={`nav-${title}`}>{title}</span>
              </Label>
              {/* The narrow sidebar has no room for the title, so a line marks the group. */}
              <span
                aria-hidden
                className="absolute inset-x-3 bottom-[18px] h-px bg-night-line opacity-0 transition-opacity duration-200 group-data-[collapsed=true]/side:opacity-100"
              />
            </div>
          )}
          <ul aria-label={title} className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
            {links.map((link) => {
              const current = isCurrent(link);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    prefetch={false}
                    aria-current={current ? "page" : undefined}
                    data-tip={link.label}
                    onClick={onPick}
                    className={clsx(ROW, FOCUS, current ? "font-semibold text-ink focus-visible:outline-ink" : QUIET)}
                  >
                    {current && <Slab />}
                    <NavIcon icon={link.icon} />
                    <Label>{link.label}</Label>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </motion.nav>
  );
}

/** Pulses while its page is loading. */
function NavIcon({ icon: Icon }: { icon: AdminLink["icon"] }) {
  const { pending } = useLinkStatus();
  return <Icon size={20} aria-hidden className={clsx("relative shrink-0", pending && "animate-pulse text-brand")} />;
}

const CELL = 11;
// Column and row of each square left over where the yellow breaks up.
const LOOSE = [
  [0, 0], [0, 1], [0, 2], [0, 3],
  [1, 0], [1, 2], [1, 3],
  [2, 0], [2, 1], [2, 3],
  [3, 2],
  [4, 0], [4, 3],
];

/** The yellow block behind the current page. It breaks into the same squares as the store's buttons. */
function Slab() {
  return (
    <motion.span
      layoutId="slab"
      layout="position"
      aria-hidden
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-0 flex"
    >
      <span className="flex-1 bg-brand" />
      <svg
        width={5 * CELL}
        height={4 * CELL}
        shapeRendering="crispEdges"
        className="-ml-px shrink-0 fill-brand group-data-[collapsed=true]/side:hidden"
      >
        {LOOSE.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x * CELL} y={y * CELL} width={CELL} height={CELL} />
        ))}
      </svg>
    </motion.span>
  );
}

function Footer({ admin }: { admin: Admin }) {
  const [state, setState] = useState<"ready" | "busy" | "failed">("ready");

  const lock = async () => {
    if (state === "busy") return;
    setState("busy");
    try {
      await adminApi.lock();
      // A full page load, so nothing from the dashboard stays in memory.
      window.location.replace("/");
    } catch {
      setState("failed");
    }
  };
  const lockLabel = { ready: "Lock dashboard", busy: "Locking…", failed: "Couldn’t lock, try again" }[state];

  return (
    <div className="shrink-0 border-t border-night-line pt-3">
      <a href="/" data-tip="View store" className={clsx(ROW, FOCUS, QUIET)}>
        <Store size={20} aria-hidden className="shrink-0" />
        <Label>View store</Label>
      </a>
      <button type="button" onClick={lock} data-tip={lockLabel} className={clsx(ROW, FOCUS, QUIET, state === "failed" && "text-flare")}>
        <Lock size={20} aria-hidden className="shrink-0" />
        <Label>
          <span aria-live="polite">{lockLabel}</span>
        </Label>
      </button>
      <div data-tip={admin.name} className="mt-3 flex items-center gap-3 px-1.5">
        <span className="shrink-0">
          <Avatar name={admin.name} />
        </span>
        <div className="min-w-0 transition-opacity duration-200 group-data-[collapsed=true]/side:opacity-0">
          <p className="truncate text-[15px] leading-5 font-semibold">{admin.name}</p>
          <p className="truncate text-[13px] leading-5 text-dust">{admin.email}</p>
        </div>
      </div>
    </div>
  );
}
