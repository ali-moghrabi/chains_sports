"use client";

import { Check, Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { adminApi } from "@/lib/admin-api";
import {
  CodeForm,
  FormError,
  leaveTo,
  SubmitButton,
  useRequest,
} from "./code-form";

type Key = { setupCode: string; secret: string; uri: string };

export function SetupForm({ next }: { next: string }) {
  const [key, setKey] = useState<Key>();
  return key ? (
    <ConnectApp authKey={key} next={next} />
  ) : (
    <SetupCode onKey={setKey} />
  );
}

function SetupCode({ onKey }: { onKey: (key: Key) => void }) {
  const { pending, error, setError, run } = useRequest();

  return (
    <>
      <h1 className="display text-4xl text-balance sm:text-5xl">
        Secure your account
      </h1>
      <p className="mt-4 mb-8 text-dust">
        The dashboard asks for a code from an authenticator app, such as Google
        Authenticator. Enter your setup code to connect yours.
      </p>
      <form
        method="post"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const setupCode = String(
            new FormData(e.currentTarget).get("setup-code") ?? "",
          ).trim();
          if (!setupCode) return setError("Enter your setup code");
          void run(async () =>
            onKey({ setupCode, ...(await adminApi.startSetup(setupCode)) }),
          );
        }}
      >
        <label
          htmlFor="setup-code"
          className="mb-3 block text-[15px] font-semibold"
        >
          Setup code
        </label>
        <input
          id="setup-code"
          name="setup-code"
          type="text"
          required
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          placeholder="XXXX-XXXX-XXXX-XXXX"
          aria-invalid={!!error}
          aria-describedby="setup-hint setup-error"
          className="h-14 w-full border border-[#7a7263] bg-night-side px-4 text-lg font-semibold tracking-wider uppercase outline-none transition-[box-shadow,border-color] placeholder:font-normal placeholder:text-dust/60 focus:border-brand focus:shadow-[0_4px_0_0_var(--color-brand)] aria-invalid:border-flare"
        />
        <p id="setup-hint" className="mt-4 text-sm text-dust">
          You got it when your account was made an admin. It works once, for 24
          hours.
        </p>
        <div className="mt-2 mb-3">
          <FormError id="setup-error">{error}</FormError>
        </div>
        <SubmitButton pending={pending}>Continue</SubmitButton>
      </form>
    </>
  );
}

function ConnectApp({
  authKey: { setupCode, secret, uri },
  next,
}: {
  authKey: Key;
  next: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <>
      <h1 className="display text-4xl text-balance sm:text-5xl">
        Connect your app
      </h1>
      <p className="mt-4 text-dust">
        Scan this with your authenticator app, then enter the code it shows.
      </p>

      <div className="mt-6 mb-8 flex flex-col gap-5 sm:flex-row">
        <div className="w-fit shrink-0 bg-white p-4">
          <QRCodeSVG
            value={uri}
            size={168}
            level="M"
            title="QR code for your authenticator app"
          />
        </div>
        <div className="min-w-0">
          <a
            href={uri}
            className="mb-4 inline-block py-1 font-semibold underline decoration-brand decoration-2 underline-offset-4 lg:hidden"
          >
            Open my authenticator app
          </a>
          <p className="text-sm text-dust">
            Can’t scan it? Type this key into the app:
          </p>
          <p className="mt-2 font-mono text-[15px] leading-6 wrap-break-word">
            {secret.match(/.{1,4}/g)?.join(" ")}
          </p>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard?.writeText(secret).then(
                () => setCopied(true),
                () => setCopied(false),
              )
            }
            className="mt-2 inline-flex h-11 items-center gap-2 text-[15px] font-semibold text-dust transition-colors hover:text-chalk"
          >
            {copied ? (
              <Check size={18} aria-hidden />
            ) : (
              <Copy size={18} aria-hidden />
            )}
            <span aria-live="polite">{copied ? "Copied" : "Copy key"}</span>
          </button>
        </div>
      </div>

      <CodeForm
        submit="Finish and open dashboard"
        send={async (code) => {
          await adminApi.finishSetup(setupCode, code);
          await leaveTo(next);
        }}
      />
    </>
  );
}
