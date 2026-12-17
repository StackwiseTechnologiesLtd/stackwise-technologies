"use client";

import { useCallback, useMemo, useState } from "react";

type Phase = "email" | "code" | "sending";

type GateTarget =
  | { kind: "token"; token: string }
  | { kind: "project"; projectId: string };

export function DeliveryPortalGate({
  target,
  initialCode,
  maskedInviteEmail,
}: {
  target: GateTarget;
  initialCode?: string;
  maskedInviteEmail?: string;
}) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(initialCode ?? "");
  const [phase, setPhase] = useState<Phase>(initialCode ? "code" : "email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(
    initialCode ? "Code from your email — confirm and open." : null,
  );

  const apiBase = useMemo(
    () =>
      target.kind === "token"
        ? `/api/delivery/${target.token}/otp`
        : `/api/delivery/p/${target.projectId}/otp`,
    [target],
  );

  const successHref = useMemo(
    () =>
      target.kind === "token"
        ? `/delivery/${target.token}`
        : `/delivery/p/${target.projectId}`,
    [target],
  );

  const sendOtp = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/send`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not send code");
      setPhase("code");
      setHint(
        "If that address matches our invite, a six-digit code is on its way. Check spam folders too.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send code");
    } finally {
      setBusy(false);
    }
  }, [apiBase, email]);

  const verify = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/verify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, otp: code }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Invalid code");
      window.location.href = successHref;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid code");
    } finally {
      setBusy(false);
    }
  }, [apiBase, code, email, successHref]);

  return (
    <div className="rounded-xl border border-line bg-panel p-6 sm:p-8">
      <h1 className="text-lg font-semibold text-foreground">Confirm your email</h1>
      <p className="mt-2 text-sm text-muted">
        This delivery link is private. We only show milestone status after you prove you are the
        person we emailed{maskedInviteEmail ? ` (${maskedInviteEmail})` : ""}.
      </p>

      {phase === "email" ? (
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void sendOtp();
          }}
        >
          <label className="block text-sm">
            <span className="font-medium text-foreground">Work email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-background px-3 py-2 text-sm"
              placeholder="you@company.com"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#541111] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send verification code"}
          </button>
        </form>
      ) : (
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void verify();
          }}
        >
          <label className="block text-sm">
            <span className="font-medium text-foreground">Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-foreground">Six-digit code</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-1 w-full rounded-lg border border-line bg-background px-3 py-2 text-sm tracking-widest"
              placeholder="000000"
            />
          </label>
          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="w-full rounded-lg bg-[#541111] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? "Checking…" : "View project status"}
          </button>
          <button
            type="button"
            className="w-full text-center text-xs text-muted underline"
            disabled={busy}
            onClick={() => {
              setPhase("email");
              setHint(null);
            }}
          >
            Use a different email
          </button>
        </form>
      )}

      {hint ? <p className="mt-4 text-xs text-muted">{hint}</p> : null}
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

/** @deprecated Use target={{ kind: 'token', token }} */
export function DeliveryPortalGateToken(props: {
  token: string;
  initialCode?: string;
  maskedInviteEmail?: string;
}) {
  return (
    <DeliveryPortalGate
      target={{ kind: "token", token: props.token }}
      initialCode={props.initialCode}
      maskedInviteEmail={props.maskedInviteEmail}
    />
  );
}