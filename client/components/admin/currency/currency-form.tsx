"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { errorText } from "@/lib/api";
import { currencyApi, type StoreCurrency } from "@/lib/currency-api";
import { formatLbp, formatUsd } from "@/lib/money";
import { formatDateTime } from "@/lib/orders-api";
import { FIELD, HINT, LABEL, Switch, YELLOW_BUTTON } from "../fields";
import { useToast } from "../toast";

const EXAMPLES = [500, 2550, 10_000];
const LOWEST = 1_000;
const HIGHEST = 10_000_000;
const group = (digits: string) => digits.replace(/\B(?=(\d{3})+$)/g, ",");

export function CurrencyForm({ initial }: { initial: StoreCurrency }) {
  const [saved, setSaved] = useState(initial);
  const [on, setOn] = useState(initial.lbpRate !== null);
  const [digits, setDigits] = useState(String(initial.lbpRate ?? ""));
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const rate = Number(digits);
  const fine = rate >= LOWEST && rate <= HIGHEST;
  const next = on ? rate : null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (on && !fine) {
      setWrong(true);
      field.current?.focus();
      return;
    }
    setBusy(true);
    try {
      setSaved(await currencyApi.save(next));
      toast.success(on ? "Prices now show in LBP too" : "Prices now show in USD only");
    } catch (error) {
      toast.error("Currency not saved", errorText(error));
    }
    setBusy(false);
  };

  return (
    <div>
      <h1 className="display text-3xl md:text-4xl">Currency</h1>
      <div className="mt-8 grid items-start gap-5 lg:grid-cols-2">
        <form noValidate onSubmit={save} className="border border-night-line bg-night-side p-5 md:p-6">
          <Switch
            id="show-lbp"
            label="Show prices in LBP too"
            hint="Every price in the store then shows Lebanese pounds beside dollars."
            checked={on}
            onChange={(e) => {
              setOn(e.target.checked);
              setWrong(false);
            }}
          />
          <div className="mt-7">
            <label htmlFor="lbp-rate" className={LABEL}>
              1 USD in LBP
            </label>
            <input
              ref={field}
              id="lbp-rate"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Such as 89,500"
              disabled={!on}
              value={group(digits)}
              aria-invalid={wrong}
              aria-describedby="rate-hint"
              onChange={(e) => {
                setDigits(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8));
                setWrong(false);
              }}
              className={clsx(FIELD, "text-xl! font-semibold tabular-nums")}
            />
            <p id="rate-hint" className={clsx(HINT, wrong && "text-flare!")}>
              {wrong
                ? "Enter a rate between 1,000 and 10,000,000."
                : "Orders keep the rate they had when you sent their delivery price."}
            </p>
          </div>
          <button
            type="submit"
            aria-disabled={busy}
            disabled={next === saved.lbpRate}
            className={clsx(YELLOW_BUTTON, "mt-6 h-12! w-full disabled:opacity-40 sm:w-auto sm:px-8!")}
          >
            {busy ? "Saving…" : "Save"}
          </button>
          {saved.changedAt && <p className={HINT}>Last changed {formatDateTime(saved.changedAt)}</p>}
        </form>

        <section aria-labelledby="examples" className="border border-night-line p-5 md:p-6">
          <h2 id="examples" className="text-xl font-bold">
            How prices will look
          </h2>
          <ul className="mt-3 divide-y divide-night-line">
            {EXAMPLES.map((cents) => (
              <li key={cents} className="flex flex-wrap items-baseline gap-x-3 py-4 text-2xl font-bold tabular-nums">
                {formatUsd(cents)}
                {on && fine && <span className="text-base font-medium text-dust">{formatLbp(cents, rate)}</span>}
              </li>
            ))}
          </ul>
          <p className={HINT}>LBP is rounded to the nearest 1,000.</p>
        </section>
      </div>
    </div>
  );
}
