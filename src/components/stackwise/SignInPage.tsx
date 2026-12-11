"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import "./sign-in-page.css";

export type SignInPageProps = {
  productName?: string;
  productBlurb?: string;
  email?: string;
  showTwoFactor?: boolean;
  className?: string;
};

/** Auth — sign-in + optional two-step panel (reference: Veriq). */
export function SignInPage({
  productName = "Veriq",
  productBlurb = "Verified risks and continuous coverage for Ledgerly.",
  email: emailDefault = "sam@ledgerly.io",
  showTwoFactor = true,
  className = "",
}: SignInPageProps) {
  const [email, setEmail] = useState(emailDefault);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);

  return (
    <div className={`sw-signin-page flex min-h-[32rem] flex-col ${className}`.trim()}>
      <div className="flex min-h-[28rem] flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
        <div className="w-full max-w-5xl">
        <div className="flex w-full flex-col items-stretch gap-4 lg:flex-row lg:items-center lg:justify-center">
          <SignInCard
            productName={productName}
            productBlurb={productBlurb}
            email={email}
            password={password}
            showPassword={showPassword}
            remember={remember}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onTogglePassword={() => setShowPassword((s) => !s)}
            onRememberChange={setRemember}
          />

          {showTwoFactor ? (
            <>
              <div className="hidden shrink-0 items-center lg:flex">
                <span className="grid size-9 place-items-center rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] text-muted shadow-[var(--admin-panel-inset)]">
                  <ArrowRightIcon />
                </span>
              </div>
              <TwoFactorCard email={email} />
            </>
          ) : null}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <span className="mr-1 text-xs font-medium text-muted">Protected by</span>
          <TrustBadge label="SOC 2 Type II" />
          <TrustBadge label="SAML SSO" />
          <TrustBadge label="2FA enforced" />
        </div>
        </div>
      </div>
    </div>
  );
}

function SignInCard({
  productName,
  productBlurb,
  email,
  password,
  showPassword,
  remember,
  onEmailChange,
  onPasswordChange,
  onTogglePassword,
  onRememberChange,
}: {
  productName: string;
  productBlurb: string;
  email: string;
  password: string;
  showPassword: boolean;
  remember: boolean;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onTogglePassword: () => void;
  onRememberChange: (v: boolean) => void;
}) {
  const emailId = useId();
  const passwordId = useId();

  return (
    <section className="sw-signin-card w-full max-w-md flex-1 p-6 sm:p-7">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">Sign in to {productName}</h1>
      <p className="mt-1 text-sm text-muted">{productBlurb}</p>

      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
      <div className="flex gap-2">
        <button type="button" className="sw-signin-btn-social">
          <GoogleGlyph />
          Google
        </button>
        <button type="button" className="sw-signin-btn-social">
          <AppleGlyph />
          Apple
        </button>
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-[var(--admin-border)]" />
        or with email
        <span className="h-px flex-1 bg-[var(--admin-border)]" />
      </div>

      <div className="space-y-4">
        <Field label="Work email" htmlFor={emailId}>
          <div className="sw-signin-field-wrap">
            <span className="sw-signin-field-icon" aria-hidden>
              <MailIcon />
            </span>
            <input
              id={emailId}
              name="email"
              type="email"
              className="sw-signin-field sw-signin-field--leading"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              autoComplete="username"
              placeholder="you@company.com"
            />
          </div>
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={passwordId} className="text-sm font-medium text-foreground">
              Password
            </label>
            <a href="#" className="sw-signin-accent text-xs font-medium">
              Forgot password?
            </a>
          </div>
          <div className="sw-signin-field-wrap">
            <span className="sw-signin-field-icon" aria-hidden>
              <LockIcon />
            </span>
            <input
              id={passwordId}
              name="password"
              type={showPassword ? "text" : "password"}
              className="sw-signin-field sw-signin-field--leading sw-signin-field--trailing"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              autoComplete="current-password"
              placeholder="Enter password"
            />
            <button
              type="button"
              className="sw-signin-field-action rounded-md p-1.5 text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={onTogglePassword}
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
          <input
            type="checkbox"
            className="size-4 rounded border-[var(--admin-border)] accent-[var(--admin-focus)]"
            checked={remember}
            onChange={(e) => onRememberChange(e.target.checked)}
          />
          Keep me signed in for 30 days
        </label>

        <button type="submit" className="sw-signin-btn-primary">
          Sign in
        </button>
      </div>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        New to {productName}?{" "}
        <a href="#" className="sw-signin-accent font-medium">
          Create an account
        </a>
      </p>
    </section>
  );
}

const OTP_LENGTH = 6;

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function emptyOtpDigits(prefill = ""): string[] {
  const from = digitsOnly(prefill).slice(0, OTP_LENGTH).split("");
  const slots = Array.from({ length: OTP_LENGTH }, (_, i) => from[i] ?? "");
  return slots;
}

const OTP_COOLDOWN_SEC = 18;

function TwoFactorCard({ email }: { email: string }) {
  const [digits, setDigits] = useState(() => emptyOtpDigits("275"));
  const [seconds, setSeconds] = useState(OTP_COOLDOWN_SEC);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const codeExpired = seconds <= 0;

  useEffect(() => {
    if (seconds <= 0) return;
    const t = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [seconds]);

  function focusAt(index: number) {
    const i = Math.max(0, Math.min(index, OTP_LENGTH - 1));
    refs.current[i]?.focus();
    refs.current[i]?.select();
  }

  function applyAt(index: number, incoming: string) {
    const chars = digitsOnly(incoming);
    if (!chars) return;
    setDigits((prev) => {
      const next = [...prev];
      let cursor = index;
      for (const char of chars) {
        if (cursor >= OTP_LENGTH) break;
        next[cursor] = char;
        cursor += 1;
      }
      queueMicrotask(() => focusAt(Math.min(cursor, OTP_LENGTH - 1)));
      return next;
    });
  }

  function onKeyDown(index: number, key: string) {
    if (key === "Backspace") {
      setDigits((prev) => {
        const next = [...prev];
        if (next[index]) {
          next[index] = "";
          queueMicrotask(() => focusAt(index));
          return next;
        }
        if (index > 0) {
          next[index - 1] = "";
          queueMicrotask(() => focusAt(index - 1));
        }
        return next;
      });
    }
  }

  const complete = digits.every((d) => d.length === 1);

  function requestNewCode() {
    setSeconds(OTP_COOLDOWN_SEC);
    setDigits(emptyOtpDigits());
    focusAt(0);
  }

  return (
    <section className="sw-signin-card w-full max-w-md flex-1 p-6 sm:p-7">
      <span className="grid size-10 place-items-center rounded-md bg-[color-mix(in_srgb,var(--admin-focus)_14%,var(--admin-surface))] text-[var(--admin-focus)]">
        <ShieldRefreshIcon />
      </span>
      <h2 className="mt-4 text-xl font-semibold tracking-tight">Two-step verification</h2>
      <p className="mt-1 text-sm leading-snug text-muted">
        Enter the 6-digit code from your authenticator app for{" "}
        <span className="font-medium text-foreground">{email}</span>.
      </p>

      <div className="sw-signin-otp-row mt-5">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            pattern="[0-9]*"
            maxLength={1}
            className="sw-signin-otp"
            value={d}
            aria-label={`Digit ${i + 1}`}
            onChange={(e) => {
              const v = e.target.value;
              const char = digitsOnly(v);
              if (!char) {
                setDigits((prev) => {
                  const next = [...prev];
                  next[i] = "";
                  return next;
                });
                return;
              }
              if (v.length > 1) applyAt(i, v);
              else {
                setDigits((prev) => {
                  const next = [...prev];
                  next[i] = char.slice(-1);
                  return next;
                });
                if (i < OTP_LENGTH - 1) queueMicrotask(() => focusAt(i + 1));
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace") e.preventDefault();
              onKeyDown(i, e.key);
            }}
            onPaste={(e) => {
              e.preventDefault();
              applyAt(i, e.clipboardData.getData("text"));
            }}
          />
        ))}
      </div>

      {codeExpired ? (
        <button type="button" className="sw-signin-resend" onClick={requestNewCode}>
          Send new code
        </button>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <ClockIcon />
          New code in 0:{seconds.toString().padStart(2, "0")}
        </p>
      )}

      <button type="button" className="sw-signin-btn-primary mt-5" disabled={!complete}>
        Verify and continue
      </button>

      <button type="button" className="sw-signin-btn-outline mt-2">
        <KeyIcon />
        Use a passkey instead
      </button>

      <p className="mt-4 text-center text-sm text-muted">
        Lost your device?{" "}
        <a href="#" className="sw-signin-accent font-medium">
          Use a recovery code
        </a>
      </p>
    </section>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function TrustBadge({ label }: { label: string }) {
  return (
    <span className="sw-signin-trust">
      <ShieldMiniIcon />
      {label}
    </span>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 18 18" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.71v2.26h2.92a8.78 8.78 0 0 0 2.68-6.61Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.55-1.86.88-3.04.88-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.97 10.73A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.19.29-1.73V4.94H.96a9 9 0 0 0 0 8.12l3.01-2.33Z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.33l2.58-2.58C13.46.89 11.43 0 9 0 5.48 0 2.35 2.24.96 5.49l3.01 2.33C4.68 5.74 6.66 3.58 9 3.58Z" />
    </svg>
  );
}

function AppleGlyph() {
  return (
    <svg viewBox="0 0 18 18" className="size-4" fill="currentColor" aria-hidden>
      <path d="M12.77 9.54c0-2.18 1.78-3.23 1.86-3.29-1.01-1.48-2.58-1.68-3.14-1.7-1.34-.14-2.61.79-3.29.79-.69 0-1.75-.77-2.88-.75-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.63 1.11 8.8.74 1.07 1.62 2.27 2.78 2.23 1.12-.05 1.54-.72 2.89-.72 1.35 0 1.73.72 2.91.69 1.2-.02 1.96-1.09 2.69-1.16.84-.07 1.46-.51 2.1-1.58.66-.96 1.03-2.26 1.05-2.32-.02-.01-2.02-.78-2.04-3.09Z" />
      <path d="M10.82 2.59c.62-.75 1.04-1.79.92-2.83-.89.04-1.97.59-2.61 1.34-.57.66-1.07 1.72-.93 2.73 1 .08 2.02-.51 2.62-1.24Z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
      <path d="M3 6.5l7 5 7-5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <rect x="4.5" y="9" width="11" height="8" rx="1.5" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M2.5 10s2.5-5 7.5-5 7.5 5 7.5 5-2.5 5-7.5 5-7.5-5-7.5-5Z" />
      <circle cx="10" cy="10" r="2.25" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M3 3l14 14M8.2 8.2A2.5 2.5 0 0 0 10 12.5a2.5 2.5 0 0 0 2.2-1.3M6.4 6.5A7.4 7.4 0 0 0 2.5 10s2.5 5 7.5 5a7.4 7.4 0 0 0 3.9-1.1M13.6 13.5A7.4 7.4 0 0 0 17.5 10s-2.5-5-7.5-5" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShieldRefreshIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M10 2.75l6 2.5v5c0 3.5-2.5 6-6 7-3.5-1-6-3.5-6-7v-5l6-2.5Z" />
      <path d="M10 7v3l2 1" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="7" cy="7" r="5.5" />
      <path d="M7 4v3l2 1" strokeLinecap="round" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <circle cx="5.5" cy="10.5" r="2.75" />
      <path d="M7.75 8.25L13 3" strokeLinecap="round" />
      <path d="M11 3h2v2" />
    </svg>
  );
}

function ShieldMiniIcon() {
  return (
    <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M6 1.25l4 1.65v3.1c0 2.35-1.65 4-4 4.75-2.35-.75-4-2.4-4-4.75v-3.1l4-1.65Z" />
    </svg>
  );
}