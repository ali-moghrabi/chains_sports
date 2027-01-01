"use client";

import Link from "next/link";
import { authApi } from "@/lib/auth-api";
import { AuthForm, PasswordField, TextField } from "./form-parts";
import { emailRule, useAuthForm } from "./use-auth-form";
import { useNextQuery } from "./use-next-query";

const RULES = {
  email: emailRule,
  password: (value: string) => (value ? undefined : "Enter your password"),
};

export function LoginForm() {
  const nextQuery = useNextQuery();
  const state = useAuthForm(RULES, (data) =>
    authApi.login({
      email: String(data.get("email")),
      password: String(data.get("password")),
      remember: data.has("remember"),
    }),
  );

  return (
    <AuthForm
      title="Welcome back"
      submit={{ label: "Log in", busy: "Logging in…" }}
      state={state}
      footer={
        <>
          New to Chains Sports?{" "}
          <Link href={`/signup${nextQuery}`} className="auth-link">
            Create an account
          </Link>
        </>
      }
    >
      <TextField label="Email" type="email" autoComplete="username" spellCheck={false} enterKeyHint="next" {...state.field("email")} />
      <PasswordField label="Password" autoComplete="current-password" enterKeyHint="done" {...state.field("password")} />
      <label className="rise -mt-2 flex w-fit cursor-pointer items-center gap-3 py-2 text-[15px]">
        <input type="checkbox" name="remember" className="size-5 accent-ink focus-visible:outline-ink" />
        Keep me logged in
      </label>
    </AuthForm>
  );
}
