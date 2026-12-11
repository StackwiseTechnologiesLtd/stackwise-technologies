"use client";

import { StackwiseSelect } from "@/components/stackwise/StackwiseSelect";
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_INPUT } from "@/lib/ui/admin";
import { useId, useState, type ReactNode } from "react";

import "./add-card-modal.css";

export type AddCardFormValues = {
  cardNumber: string;
  expiry: string;
  cvc: string;
  name: string;
  country: string;
  defaultMethod: boolean;
};

export type AddCardModalProps = {
  title?: string;
  subtitle?: string;
  values?: Partial<AddCardFormValues>;
  onClose?: () => void;
  onSave?: (values: AddCardFormValues) => void;
  saveLabel?: string;
  footnote?: string;
  className?: string;
};

const DEFAULT_VALUES: AddCardFormValues = {
  cardNumber: "4242 4242 4242 4242",
  expiry: "08 / 28",
  cvc: "",
  name: "Ethan Cole",
  country: "us",
  defaultMethod: true,
};

const COUNTRY_OPTIONS = [
  { value: "us", label: "United States" },
  { value: "gb", label: "United Kingdom" },
  { value: "de", label: "Germany" },
  { value: "ng", label: "Nigeria" },
];

/** Auth & payments — add card dialog with live preview (reference: Loopo add card). */
export function AddCardModal({
  title = "Add a card",
  subtitle = "Used for your Loopo plan and any add-ons.",
  values: valuesProp,
  onClose,
  onSave,
  saveLabel = "Save card",
  footnote = "You won't be charged now",
  className = "",
}: AddCardModalProps) {
  const formId = useId();
  const [values, setValues] = useState<AddCardFormValues>({ ...DEFAULT_VALUES, ...valuesProp });

  function patch<K extends keyof AddCardFormValues>(key: K, next: AddCardFormValues[K]) {
    setValues((v) => ({ ...v, [key]: next }));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${formId}-title`}
      className={`flex max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[0_24px_48px_-12px_rgb(0_0_0/0.28)] ${className}`}
    >
      <header className="flex items-start gap-3 border-b border-[var(--admin-border)] px-5 py-4 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ff6b4a]/12 text-[#ff5a3c]">
          <CardGlyphIcon />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${formId}-title`} className="text-lg font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
        </div>
        {onClose ? (
          <button
            type="button"
            className="sw-add-card-close grid size-8 shrink-0 place-items-center rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)]"
            aria-label="Close"
            onClick={onClose}
          >
            <CloseGlyphIcon />
          </button>
        ) : null}
      </header>

      <div className="relative grid gap-6 px-5 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] sm:px-6 sm:py-6">
        <form
          id={formId}
          className="flex min-w-0 flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave?.(values);
          }}
        >
          <Field label="Card number">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <CardGlyphIcon small />
              </span>
              <input
                className={`${ADMIN_INPUT} sw-add-card-input sw-add-card-input--number sw-add-card-accent pl-9 pr-14`}
                value={values.cardNumber}
                onChange={(e) => patch("cardNumber", formatCardNumber(e.target.value))}
                inputMode="numeric"
                autoComplete="cc-number"
                maxLength={23}
                placeholder="0000 0000 0000 0000"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded bg-[#1a1f71] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white">
                VISA
              </span>
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Expiry">
              <input
                className={`${ADMIN_INPUT} sw-add-card-input sw-add-card-input--number`}
                value={values.expiry}
                onChange={(e) => patch("expiry", formatExpiry(e.target.value))}
                inputMode="numeric"
                autoComplete="cc-exp"
                maxLength={7}
                placeholder="MM / YY"
              />
            </Field>
            <Field label="CVC">
              <div className="relative">
                <input
                  className={`${ADMIN_INPUT} sw-add-card-input sw-add-card-input--number pr-9`}
                  value={values.cvc}
                  onChange={(e) => patch("cvc", formatCvc(e.target.value))}
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  maxLength={3}
                  placeholder="···"
                />
                <span
                  className="pointer-events-none absolute right-3 top-1/2 grid size-4 -translate-y-1/2 place-items-center rounded-full border border-[var(--admin-border)] text-[9px] text-muted"
                  title="Card security code"
                  aria-hidden
                >
                  i
                </span>
              </div>
            </Field>
          </div>

          <Field label="Name on card">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <UserGlyphIcon />
              </span>
              <input
                className={`${ADMIN_INPUT} sw-add-card-input pl-9`}
                value={values.name}
                onChange={(e) => patch("name", formatCardholderName(e.target.value))}
                autoComplete="cc-name"
                maxLength={64}
                placeholder="Name on card"
              />
            </div>
          </Field>

          <Field label="Country" hint="Used for tax and fraud checks">
            <StackwiseSelect
              className="sw-add-card-select"
              aria-label="Country"
              value={values.country}
              onChange={(v) => patch("country", v)}
              options={COUNTRY_OPTIONS}
              leading={<BankGlyphIcon />}
            />
          </Field>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-foreground">
            <input
              type="checkbox"
              className="mt-0.5 size-4 rounded border-[var(--admin-border)] accent-[#ff5a3c]"
              checked={values.defaultMethod}
              onChange={(e) => patch("defaultMethod", e.target.checked)}
            />
            Make this the default payment method
          </label>
        </form>

        <aside className="min-w-0 sm:pt-1">
          <p className="mb-2 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">Preview</p>
          <div className="sw-add-card-preview-panel">
            <PaymentCardPreview
              brand="Harbor & Co."
              last4={lastFour(values.cardNumber)}
              name={values.name}
              expiry={previewExpiry(values.expiry)}
            />
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
              <LockGlyphIcon />
              Encrypted and stored by Stripe
            </p>
          </div>
        </aside>
      </div>

      <footer className="flex flex-col-reverse gap-3 border-t border-[var(--admin-border)] bg-[color-mix(in_srgb,var(--admin-canvas)_40%,var(--admin-surface))] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm text-muted">{footnote}</p>
        <div className="flex flex-wrap justify-end gap-2">
          {onClose ? (
            <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onClose}>
              Cancel
            </button>
          ) : null}
          <button type="submit" form={formId} className={`${ADMIN_BTN_PRIMARY} gap-1.5 bg-[#2b2b2f] hover:opacity-95`}>
            <LockGlyphIcon className="text-white/90" />
            {saveLabel}
          </button>
        </div>
      </footer>
    </div>
  );
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

function formatCvc(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 3);
}

function formatCardholderName(raw: string): string {
  return raw.replace(/[^\p{L}\s'.-]/gu, "").slice(0, 64);
}

function lastFour(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, "");
  return digits.slice(-4) || "4242";
}

function previewExpiry(expiry: string): string {
  const digits = expiry.replace(/\D/g, "");
  if (digits.length < 4) return expiry.replace(/\s/g, "") || "··/··";
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-foreground">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function PaymentCardPreview({
  brand,
  last4,
  name,
  expiry,
}: {
  brand: string;
  last4: string;
  name: string;
  expiry: string;
}) {
  return (
    <div className="sw-add-card-visual aspect-[1.58/1] p-4 text-[11px]">
      <div className="relative z-[1] flex h-full flex-col">
        <div className="flex items-start justify-between gap-2">
          <span className="font-semibold">{brand}</span>
          <span className="text-white/85">Credit</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="sw-add-card-chip" aria-hidden />
          <span className="text-sm tracking-[0.18em] text-white/95">
            ···· ···· ···· {last4}
          </span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4 text-[9px] uppercase tracking-wide text-white/75">
          <div>
            <div>Cardholder</div>
            <div className="mt-0.5 truncate text-xs font-medium normal-case tracking-normal text-white">
              {name.trim() || "—"}
            </div>
          </div>
          <div className="text-center">
            <div>Expires</div>
            <div className="mt-0.5 text-xs font-medium normal-case tracking-normal text-white">{expiry}</div>
          </div>
          <div className="flex -space-x-2" aria-hidden>
            <span className="size-5 rounded-full bg-white/95" />
            <span className="size-5 rounded-full bg-white/55" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CardGlyphIcon({ small }: { small?: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={small ? "size-4" : "size-5"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      aria-hidden
    >
      <rect x="2.5" y="5" width="15" height="10" rx="1.5" />
      <path d="M2.5 8.5h15" />
    </svg>
  );
}

function UserGlyphIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <circle cx="10" cy="7" r="2.75" />
      <path d="M4.5 16.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
    </svg>
  );
}

function BankGlyphIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M3 8.5L10 4l7 4.5" />
      <path d="M4.5 8.5V14M8 8.5V14M12 8.5V14M15.5 8.5V14" />
      <path d="M3.5 14h13" />
    </svg>
  );
}

function CloseGlyphIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" strokeLinecap="round" />
    </svg>
  );
}

function LockGlyphIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`size-3.5 shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      aria-hidden
    >
      <rect x="3.5" y="7" width="9" height="6.5" rx="1" />
      <path d="M5.5 7V5.25a2.75 2.75 0 0 1 5.5 0V7" />
    </svg>
  );
}