"use client";

import clsx from "clsx";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { PixelButton } from "../pixel-button";
import type { useAuthForm } from "./use-auth-form";

type InputProps = { label: string; name: string; error?: string; hint?: React.ReactNode } & React.ComponentProps<"input">;

export function TextField({ label, name, error, hint, className, children, ...input }: InputProps) {
  const described = clsx(error && `${name}-error`, hint && `${name}-hint`);
  return (
    <div className="rise">
      <label htmlFor={name} className="mb-2 block text-[15px] font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          required
          aria-invalid={!!error}
          aria-describedby={described || undefined}
          className={clsx(
            "h-13 w-full border bg-white px-4 text-base outline-none",
            "shadow-[0_0_0_0_var(--color-brand)] transition-[box-shadow,border-color] duration-200",
            "focus:border-ink focus:shadow-[0_4px_0_0_var(--color-brand)]",
            error ? "border-signal" : "border-ink/45 hover:border-ink",
            className,
          )}
          {...input}
        />
        {children}
      </div>
      {/* Always takes up a line, so an error never moves the button under the pointer. */}
      <div className="min-h-7 pt-2 text-sm leading-5">
        {error && (
          <p id={`${name}-error`} className="font-medium text-signal">
            {error}
          </p>
        )}
        {hint && (
          <div id={`${name}-hint`} hidden={!!error} className="text-steel">
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}

export function PasswordField(props: InputProps) {
  const [shown, setShown] = useState(false);
  return (
    <TextField {...props} type={shown ? "text" : "password"} autoCapitalize="none" spellCheck={false} className="pr-14">
      <button
        type="button"
        aria-label="Show password"
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 grid w-13 place-items-center text-steel hover:text-ink focus-visible:outline-ink"
      >
        {shown ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </TextField>
  );
}

/** The heading, message area and submit button around a form's fields. */
export function AuthForm({
  title,
  submit,
  state,
  footer,
  children,
}: {
  title: string;
  submit: { label: string; busy: string };
  state: ReturnType<typeof useAuthForm>;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <h1 className="display rise text-4xl sm:text-5xl">{title}</h1>
      {/* post: if scripts fail to load, a password must never end up in the address bar. */}
      <form ref={state.form} method="post" noValidate onSubmit={state.onSubmit} className="mt-8 grid gap-2">
        {children}
        <div role="alert">
          {state.formError && (
            <p className="border-l-4 border-signal bg-white px-4 py-3 text-[15px] font-medium">{state.formError}</p>
          )}
        </div>
        <p aria-live="polite" className="sr-only">
          {state.announcement}
        </p>
        <PixelButton type="submit" variant="solid" aria-disabled={state.pending} className="rise mt-2 h-13 w-full">
          {state.pending ? submit.busy : submit.label}
        </PixelButton>
      </form>
      <p className="rise mt-8 text-[15px] text-steel">{footer}</p>
    </>
  );
}
