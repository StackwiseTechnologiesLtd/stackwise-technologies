"use client";

import { AdminActionButton } from "@/components/admin/AdminActionButton";
import { OtpInput } from "@/components/admin/OtpInput";
import Mark from "@/components/Mark";
import { useToast } from "@/components/ToastProvider";
import { SITE_NAME } from "@/lib/content";
import { ADMIN_BTN_GHOST, ADMIN_INPUT, ADMIN_PANEL } from "@/lib/ui/admin";
import { useRouter } from "next/navigation";
import { useState } from "react";

const LOGIN_FIELD =
  `${ADMIN_INPUT} min-h-11 px-3.5 py-2.5 text-[15px] transition-[border-color,box-shadow] duration-150`;

export default function AdminLoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        error?: string;
        dispatched?: boolean;
      };
      if (!res.ok) throw new Error(data.error ?? "Unable to send code");
      if (data.dispatched === false) {
        toast.error(
          "This email is not authorized. Use an owner email (ADMIN_EMAILS) or ask an owner to invite you under Members.",
        );
        return;
      }
      setStep("otp");
      toast.toast("Verification code sent — check your inbox.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to send code");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtpWithCode(code: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: code }),
      });
      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) throw new Error(data.error ?? "Invalid code");
      router.push(data.redirectTo ?? "/admin");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    await verifyOtpWithCode(otp);
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center px-4 py-10"
      style={{
        paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))",
        paddingTop: "max(2.5rem, env(safe-area-inset-top))",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
      >
        <div className="absolute left-1/2 top-[18%] h-64 w-64 -translate-x-1/2 rounded-full bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] blur-3xl" />
      </div>

      <div
        className={`relative w-full max-w-[26rem] ${ADMIN_PANEL} p-7 sm:p-9`}
      >
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl border border-[var(--admin-border)] bg-[var(--admin-canvas)] shadow-[var(--admin-panel-inset)]">
            <Mark className="size-8" gradientId="sw-mark-admin-login" />
          </span>
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Agency console
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {SITE_NAME}
            </h1>
            <p className="text-sm text-muted">
              Sign in with a one-time code sent to your work email.
            </p>
          </div>
        </div>

        {step === "email" ? (
          <form onSubmit={sendOtp} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="admin-login-email" className="block text-sm font-medium text-foreground">
                Work email
              </label>
              <input
                id="admin-login-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={LOGIN_FIELD}
                placeholder="you@company.com"
              />
              <p className="text-xs leading-relaxed text-muted">
                Owners and invited portal members only. No password — we email a 6-digit code.
              </p>
            </div>
            <AdminActionButton
              type="submit"
              variant="primary"
              busy={loading}
              busyLabel="Sending code…"
              disabled={!email.trim()}
              className="min-h-11 w-full !px-4 text-[15px] font-semibold"
            >
              Send verification code
            </AdminActionButton>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-5">
            <p className="text-center text-sm text-muted">
              Code sent to{" "}
              <span className="font-medium text-foreground">{email}</span>
            </p>
            <div className="space-y-3">
              <p
                id="otp-input-label"
                className="text-center text-xs font-medium uppercase tracking-wide text-muted"
              >
                Verification code
              </p>
              <OtpInput
                variant="admin"
                value={otp}
                onChange={setOtp}
                autoFocus
                disabled={loading}
                onComplete={(code) => {
                  if (!loading) {
                    void verifyOtpWithCode(code);
                  }
                }}
              />
            </div>
            <AdminActionButton
              type="submit"
              variant="primary"
              busy={loading}
              busyLabel="Verifying…"
              disabled={otp.length !== 6}
              className="min-h-11 w-full !px-4 text-[15px] font-semibold"
            >
              Sign in
            </AdminActionButton>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
              }}
              className={`min-h-10 w-full ${ADMIN_BTN_GHOST}`}
            >
              Use a different email
            </button>
          </form>
        )}
      </div>
    </div>
  );
}