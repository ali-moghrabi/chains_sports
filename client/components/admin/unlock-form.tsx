"use client";

import { adminApi } from "@/lib/admin-api";
import { CodeForm, leaveTo } from "./code-form";

export function UnlockForm({ next }: { next: string }) {
  return (
    <>
      <h1 className="display text-4xl text-balance sm:text-5xl">Confirm it’s you</h1>
      <p className="mt-4 mb-8 text-dust">
        Open your authenticator app and enter the code for Chains Sports Admin.
      </p>
      <CodeForm
        submit="Open dashboard"
        autoFocus
        send={async (code) => {
          await adminApi.unlock(code);
          await leaveTo(next);
        }}
      />
    </>
  );
}
