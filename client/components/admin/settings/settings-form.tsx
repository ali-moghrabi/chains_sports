"use client";

import clsx from "clsx";
import { Mail, Send, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { errorText } from "@/lib/api";
import { toCents } from "@/lib/money";
import { formatDateTime } from "@/lib/orders-api";
import { type AdminSettings, settingsApi, type SettingsInput, type SettingsPage } from "@/lib/settings-api";
import { chatLink } from "@/lib/whatsapp";
import { Card, FIELD, HINT, LABEL, LINE_BUTTON, Problem, Switch, YELLOW_BUTTON } from "../fields";
import { useToast } from "../toast";

/** Loose on purpose. The backend has the last word. */
const PHONE = /^\+?[\d\s().-]{7,24}$/;

type Draft = Omit<SettingsInput, "minOrder"> & { minOrder: string };
type Errors = Record<string, string | undefined>;

/** "+96171262186" becomes "+961 71 262 186". */
const readable = (phone: string) => phone.replace(/^(\+961)(\d{1,2})(\d{3})(\d{3})$/, "$1 $2 $3 $4");

const toDraft = ({ minOrder, whatsapp, ...rest }: AdminSettings): Draft => ({
  whatsapp: readable(whatsapp),
  emailOnConfirm: rest.emailOnConfirm,
  emailOnCancel: rest.emailOnCancel,
  ordersOpen: rest.ordersOpen,
  closedMessage: rest.closedMessage,
  minOrder: minOrder ? (minOrder / 100).toFixed(2) : "",
});

export function SettingsForm({ settings, emailAddress, emailProblem }: SettingsPage) {
  const [draft, setDraft] = useState(() => toDraft(settings));
  const [saved, setSaved] = useState(settings);
  const [errors, setErrors] = useState<Errors>({});
  const [changed, setChanged] = useState(false);
  const [problem, setProblem] = useState(emailProblem);
  const [busy, setBusy] = useState<"save" | "test" | null>(null);
  const toast = useToast();

  const set = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setChanged(true);
    if (Object.keys(errors).length) setErrors({});
  };

  // Asks before closing or reloading the tab while something isn't saved.
  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const showErrors = (found: Errors, text: string) => {
    const ids = Object.keys(found);
    setErrors(found);
    const first = document.getElementById(ids[0]);
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: "center" });
    toast.error(ids.length === 1 ? (found[ids[0]] ?? "") : `${ids.length} fields need a look`, text);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const amount = draft.minOrder.trim();
    // toCents doesn't take zero, which here just means no minimum.
    const minOrder = /^[0.,\s]*$/.test(amount) ? 0 : toCents(amount);
    const all: Errors = {
      ...(PHONE.test(draft.whatsapp.trim()) ? {} : { whatsapp: "Enter a number like 71 234 567" }),
      ...(minOrder === null ? { "min-order": "Enter an amount like 20 or 20.50" } : {}),
    };
    if (minOrder === null || Object.keys(all).length) return showErrors(all, "Your changes aren’t saved yet.");

    setBusy("save");
    try {
      const { whatsapp, emailOnConfirm, emailOnCancel, ordersOpen, closedMessage } = draft;
      const next = await settingsApi.save({
        whatsapp,
        emailOnConfirm,
        emailOnCancel,
        ordersOpen,
        closedMessage,
        minOrder,
      });
      setSaved(next);
      setDraft(toDraft(next));
      setChanged(false);
      toast.success("Settings saved");
    } catch (error) {
      toast.error("Settings not saved", errorText(error));
    }
    setBusy(null);
  };

  const test = async () => {
    if (busy) return;
    setBusy("test");
    try {
      await settingsApi.testEmail();
      setProblem(null);
      toast.success("Test sent", `Look in the inbox of ${emailAddress}, and in spam too.`);
    } catch (error) {
      toast.error("Test not sent", errorText(error));
    }
    setBusy(null);
  };

  return (
    // Fields stay locked while saving, so nothing typed meanwhile is lost when the answer fills the form again.
    <form noValidate onSubmit={save}>
      <div className="sticky top-16 z-20 -mx-5 -mt-8 flex items-center justify-between gap-3 border-b border-night-line bg-night px-5 py-4 md:-mx-10 md:-mt-10 md:px-10 lg:top-0">
        <h1 className="display text-xl sm:text-3xl">Settings</h1>
        <button type="submit" disabled={!changed} aria-disabled={!!busy} className={clsx(YELLOW_BUTTON, "min-w-28 disabled:opacity-40")}>
          {busy === "save" ? "Saving…" : "Save"}
        </button>
      </div>

      <fieldset disabled={busy === "save"} className="mt-6 grid items-start gap-5 xl:grid-cols-2">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <Card title="WhatsApp">
            <div>
              <label htmlFor="whatsapp" className={LABEL}>
                Store’s WhatsApp number
              </label>
              <input
                id="whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                maxLength={24}
                placeholder="71 234 567"
                value={draft.whatsapp}
                aria-invalid={!!errors.whatsapp}
                aria-describedby={errors.whatsapp ? "whatsapp-error" : "whatsapp-hint"}
                onChange={(e) => set({ whatsapp: e.target.value })}
                className={FIELD}
              />
              <Problem id="whatsapp" errors={errors} />
              <p id="whatsapp-hint" className={HINT}>
                Customers write to this number about their orders. Lebanese numbers don’t need a country code.{" "}
                <a
                  href={chatLink(saved.whatsapp)}
                  target="_blank"
                  rel="noopener"
                  className="inline-block py-1 text-chalk underline underline-offset-4 hover:text-brand"
                >
                  Try the saved number
                </a>
              </p>
            </div>
          </Card>

          <Card title="Taking orders">
            <Switch
              id="orders-open"
              label="Take new orders"
              hint="Turn it off for a holiday. The shop stays open to look around, and orders you already have go on."
              checked={draft.ordersOpen}
              onChange={(e) => set({ ordersOpen: e.target.checked })}
            />
            {!draft.ordersOpen && (
              <div>
                <label htmlFor="closed-message" className={LABEL}>
                  Message to customers
                </label>
                <textarea
                  id="closed-message"
                  rows={3}
                  maxLength={200}
                  placeholder="We’re not taking orders at the moment. Please try again later."
                  value={draft.closedMessage}
                  onChange={(e) => set({ closedMessage: e.target.value })}
                  className={clsx(FIELD, "h-auto resize-y py-3 leading-relaxed")}
                />
                <p className={HINT}>Shows in the cart and at checkout.</p>
              </div>
            )}
            <div>
              <label htmlFor="min-order" className={LABEL}>
                Minimum order ($)
              </label>
              <input
                id="min-order"
                inputMode="decimal"
                autoComplete="off"
                maxLength={8}
                placeholder="No minimum"
                value={draft.minOrder}
                aria-invalid={!!errors["min-order"]}
                aria-describedby={errors["min-order"] ? "min-order-error" : "min-order-hint"}
                onChange={(e) => set({ minOrder: e.target.value })}
                className={FIELD}
              />
              <Problem id="min-order" errors={errors} />
              <p id="min-order-hint" className={HINT}>
                Counts the products only, not delivery. Leave it empty for no minimum.
              </p>
            </div>
          </Card>
        </div>

        <Card title="Order emails">
          {(!emailAddress || problem) && (
            <div className="flex gap-3 border border-flare p-4 text-[15px]">
              <TriangleAlert size={20} aria-hidden className="mt-0.5 shrink-0 text-flare" />
              <p className="min-w-0 wrap-anywhere">
                {emailAddress && problem ? (
                  <>
                    <span className="font-semibold">The last order email wasn’t sent</span> ({formatDateTime(problem.at)}).{" "}
                    {problem.text}
                  </>
                ) : (
                  <>
                    <span className="font-semibold">Emails can’t be sent yet.</span> The server still needs GMAIL_USER and
                    GMAIL_APP_PASSWORD in its .env file.
                  </>
                )}
              </p>
            </div>
          )}
          {emailAddress && (
            <div>
              <h3 className={LABEL}>New orders arrive at</h3>
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
                <p className="flex min-w-0 items-center gap-2.5 font-semibold">
                  <Mail size={19} aria-hidden className="shrink-0 text-brand" />
                  <span className="min-w-0 wrap-anywhere">{emailAddress}</span>
                </p>
                <button type="button" aria-disabled={!!busy} onClick={() => void test()} className={LINE_BUTTON}>
                  <Send size={17} aria-hidden /> {busy === "test" ? "Sending…" : "Send a test"}
                </button>
              </div>
              <p className={HINT}>
                Customers get their emails from this address too. It’s set in the server’s .env file. The customer’s phone number
                and street stay in the dashboard.
              </p>
            </div>
          )}
          <Switch
            id="email-confirm"
            label="Also when a customer confirms"
            hint="They agreed to the delivery price, so the order is final."
            checked={draft.emailOnConfirm}
            onChange={(e) => set({ emailOnConfirm: e.target.checked })}
          />
          <Switch
            id="email-cancel"
            label="Also when a customer cancels"
            checked={draft.emailOnCancel}
            onChange={(e) => set({ emailOnCancel: e.target.checked })}
          />
        </Card>
      </fieldset>
      {saved.changedAt && <p className={HINT}>Last changed {formatDateTime(saved.changedAt)}</p>}
    </form>
  );
}
