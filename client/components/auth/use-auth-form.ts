"use client";

import { useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import type { User } from "@/lib/auth-api";
import { useAuth } from "./auth-provider";

type Rules = Record<string, (value: string) => string | undefined>;

export const emailRule = (value: string) => {
  if (!value.trim()) return "Enter your email address";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
    return "Enter a full email address, like name@example.com";
};

export function useAuthForm(
  rules: Rules,
  send: (data: FormData) => Promise<{ user: User }>,
) {
  const { setUser } = useAuth();
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [pending, setPending] = useState(false);

  const showErrors = (next: Record<string, string | undefined>) => {
    setErrors(next);
    const first = Object.keys(rules).find((name) => next[name]);
    if (first)
      (
        form.current?.elements.namedItem(first) as HTMLInputElement | null
      )?.focus();
    return !!first;
  };

  const field = (name: string) => ({
    name,
    error: errors[name],
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      if (!e.target.value) return;
      const error = rules[name](e.target.value);
      if (error !== errors[name]) setAnnouncement(error ?? "");
      setErrors((current) => ({ ...current, [name]: error }));
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      if (errors[name] && !rules[name](e.target.value)) {
        setErrors((current) => ({ ...current, [name]: undefined }));
        setAnnouncement("");
      }
    },
  });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    setFormError("");
    setAnnouncement("");
    const found = Object.entries(rules).map(([name, rule]) => [
      name,
      rule(String(data.get(name) ?? "")),
    ]);
    if (showErrors(Object.fromEntries(found))) return;

    setPending(true);
    try {
      setUser((await send(data)).user);
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.status === 409)
        showErrors({ email: error.message });
      else
        setFormError(
          error instanceof ApiError
            ? error.message
            : "Something went wrong. Please try again.",
        );
    }
  };

  return { form, field, onSubmit, formError, announcement, pending };
}
