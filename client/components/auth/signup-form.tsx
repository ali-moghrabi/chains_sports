"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { authApi } from "@/lib/auth-api";
import { AuthForm, PasswordField, TextField } from "./form-parts";
import { emailRule, useAuthForm } from "./use-auth-form";
import { useNextQuery } from "./use-next-query";

// Keep these the same as the backend's signup.dto.ts.
const MIN_PASSWORD = 8;
const RULES = {
  name: (value: string) => (value.trim() ? undefined : "Enter your name"),
  email: emailRule,
  password: (value: string) =>
    value.length >= MIN_PASSWORD ? undefined : `Use at least ${MIN_PASSWORD} characters`,
};

export function SignupForm() {
  const [typed, setTyped] = useState(0);
  const nextQuery = useNextQuery();
  const state = useAuthForm(RULES, (data) =>
    authApi.signup({
      name: String(data.get("name")),
      email: String(data.get("email")),
      password: String(data.get("password")),
    }),
  );
  const password = state.field("password");

  return (
    <AuthForm
      title="Create your account"
      submit={{ label: "Create account", busy: "Creating account…" }}
      state={state}
      footer={
        <>
          Already have an account?{" "}
          <Link href={`/login${nextQuery}`} className="auth-link">
            Log in
          </Link>
        </>
      }
    >
      <TextField label="Name" type="text" autoComplete="name" maxLength={80} enterKeyHint="next" {...state.field("name")} />
      <TextField label="Email" type="email" autoComplete="username" spellCheck={false} enterKeyHint="next" {...state.field("email")} />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        maxLength={128}
        enterKeyHint="done"
        {...password}
        onChange={(e) => {
          setTyped(e.target.value.length);
          password.onChange(e);
        }}
        hint={
          <span className="flex items-center justify-between gap-4">
            At least {MIN_PASSWORD} characters
            {/* One square per character still needed. */}
            <span aria-hidden className="flex gap-1">
              {Array.from({ length: MIN_PASSWORD }, (_, i) => (
                <span
                  key={i}
                  className={clsx(
                    "size-3 border transition-colors duration-150",
                    i < typed ? "border-ink bg-brand" : "border-ink/30",
                  )}
                />
              ))}
            </span>
          </span>
        }
      />
    </AuthForm>
  );
}
