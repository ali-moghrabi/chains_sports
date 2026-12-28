"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { ApiError } from "@/lib/api";

const DIGITS = 6;

/** Runs one request at a time and keeps the message to show when it fails. */
export function useRequest() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const run = async (request: () => Promise<void>) => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await request();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    }
    setPending(false);
  };
  return { pending, error, setError, run };
}

export function FormError({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} role="alert" className="min-h-6 text-[15px] font-medium text-flare">
      {children}
    </p>
  );
}

export function SubmitButton({ pending, busy = "Checking…", children }: { pending: boolean; busy?: string; children: string }) {
  return (
    <button
      type="submit"
      aria-disabled={pending}
      className="h-13 w-full bg-brand text-[15px] font-semibold text-ink transition-colors hover:bg-[#ffcb2e] focus-visible:outline-chalk aria-disabled:opacity-70"
    >
      {pending ? busy : children}
    </button>
  );
}

/** The 6-digit field with its button. `send` gets the code. On success it should leave the page. */
export function CodeForm({ submit, send, autoFocus }: { submit: string; send: (code: string) => Promise<void>; autoFocus?: boolean }) {
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { pending, error, setError, run } = useRequest();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < DIGITS) {
      setError("Enter all 6 digits");
      input.current?.focus();
      return;
    }
    await run(async () => {
      try {
        await send(code);
      } catch (failure) {
        setCode("");
        input.current?.focus();
        throw failure;
      }
    });
  };

  return (
    <form method="post" noValidate onSubmit={onSubmit}>
      <label htmlFor="code" className="mb-3 block text-[15px] font-semibold">
        6-digit code
      </label>
      {/* One real field, so pasting, autofill and screen readers work. The boxes only draw what it holds. */}
      <div className="relative">
        <div aria-hidden className="grid grid-cols-6 gap-2">
          {Array.from({ length: DIGITS }, (_, i) => (
            <span
              key={i}
              className={clsx(
                "grid h-16 place-items-center border bg-night-side text-2xl font-bold tabular-nums transition-colors",
                focused && i === Math.min(code.length, DIGITS - 1)
                  ? "border-brand shadow-[0_4px_0_0_var(--color-brand)]"
                  : error
                    ? "border-flare"
                    : "border-[#7a7263]",
              )}
            >
              {code[i]}
            </span>
          ))}
        </div>
        <input
          ref={input}
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          enterKeyHint="done"
          required
          autoFocus={autoFocus}
          value={code}
          aria-invalid={!!error}
          aria-describedby="code-error"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // Typing always continues at the end, where the boxes show it.
          onSelect={(e) => e.currentTarget.setSelectionRange(code.length, code.length)}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, "").slice(0, DIGITS));
            if (error) setError("");
          }}
          className="absolute inset-0 size-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
        />
      </div>
      <div className="mt-3 mb-3">
        <FormError id="code-error">{error}</FormError>
      </div>
      <SubmitButton pending={pending}>{submit}</SubmitButton>
    </form>
  );
}

/** Leaves with a full page load, so the server checks the new cookie. Never settles, so the button stays busy. */
export function leaveTo(path: string): Promise<never> {
  window.location.replace(path);
  return new Promise(() => {});
}
