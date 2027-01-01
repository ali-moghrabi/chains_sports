"use client";

import { ArrowRight, LayoutDashboard, Package } from "lucide-react";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { authApi } from "@/lib/auth-api";
import { Panel } from "../panel";
import { PixelButton } from "../pixel-button";
import { useAuth } from "./auth-provider";

type Props = {
  open: boolean;
  onClose: () => void;
  /** How many orders wait for the customer's yes. */
  waiting: number;
};

export function AccountPanel({ open, onClose, waiting }: Props) {
  const { user, setUser } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const logout = async () => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await authApi.logout();
      onClose();
      setUser(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Panel open={open} onClose={onClose} side="right" title="Account" className="p-5 md:p-7">
      {user && (
        <>
          <p className="display mt-8 text-3xl break-words">Hi, {user.name}</p>
          <p className="mt-2 break-words text-steel">{user.email}</p>
          <PixelButton href="/orders" onClick={onClose} variant="light" className="group mt-8 h-16 w-full shrink-0 px-0!">
            <span className="grid h-full w-16 place-items-center border-r border-ink">
              <Package size={24} aria-hidden />
            </span>
            <span className="flex-1 px-5 text-left text-base">
              My orders
              {waiting > 0 && (
                <span className="block text-sm font-medium text-signal">
                  {waiting === 1 ? "1 needs your confirmation" : `${waiting} need your confirmation`}
                </span>
              )}
            </span>
            <ArrowRight
              size={20}
              aria-hidden
              className="mr-5 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
            />
          </PixelButton>
          {/* Only a shortcut. The server decides who may open /admin. */}
          {user.role === "admin" && (
            <PixelButton href="/admin" variant="solid" className="group mt-3 h-16 w-full shrink-0 px-0!">
              <span className="grid h-full w-16 place-items-center bg-brand text-ink">
                <LayoutDashboard size={24} aria-hidden />
              </span>
              <span className="flex-1 px-5 text-left text-base">Admin dashboard</span>
              <ArrowRight
                size={20}
                aria-hidden
                className="mr-5 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
              />
            </PixelButton>
          )}
          <div role="alert" className="mt-auto pb-3 text-[15px] font-medium text-signal">
            {error}
          </div>
          <PixelButton variant="solid" onClick={logout} aria-disabled={pending} className="w-full">
            {pending ? "Logging out…" : "Log out"}
          </PixelButton>
        </>
      )}
    </Panel>
  );
}
