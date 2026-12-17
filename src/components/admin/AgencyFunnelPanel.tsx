"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import type { AgencyFunnelReport, FunnelWindowDays } from "@/lib/admin/funnel";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";

export function AgencyFunnelPanel({ initialDays = 30 }: { initialDays?: FunnelWindowDays }) {
  const [days, setDays] = useState<FunnelWindowDays>(initialDays);
  const [report, setReport] = useState<AgencyFunnelReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/funnel?days=${days}`);
      if (!res.ok) throw new Error("Could not load funnel");
      setReport((await res.json()) as AgencyFunnelReport);
    } catch {
      setError("Funnel data unavailable.");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  const createdSum =
    report?.stages.reduce((sum, row) => sum + row.createdInWindow, 0) ?? 0;

  return (
    <div className="space-y-6 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Pipeline funnel
          </h1>
          <p className="mt-1 text-sm text-muted">
            Active CRM stages vs new opportunities in the selected window.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {([30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                days === d
                  ? "bg-[var(--admin-nav-active)] text-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {d} days
            </button>
          ))}
          <a
            href={`/api/admin/funnel/export?days=${days}`}
            className={ADMIN_BTN_SECONDARY}
          >
            Export CSV
          </a>
        </div>
      </header>

      {loading && !report ? <p className="text-sm text-muted">Loading…</p> : null}
      {error ? <p className="text-sm text-muted">{error}</p> : null}

      {report ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Active pipeline" value={report.activeTotal} />
            <Stat label={`New in ${days}d`} value={createdSum} />
            <Stat label={`Won in ${days}d`} value={report.wonInWindow} />
          </div>

          <ul className="divide-y divide-[var(--admin-border)] rounded-xl border border-[var(--admin-border)] md:hidden">
            {report.stages
              .filter((row) => row.activeCount > 0 || row.createdInWindow > 0)
              .map((row) => (
                <li key={row.stage} className="px-4 py-3 text-sm">
                  <p className="font-medium text-foreground">{row.label}</p>
                  <p className="mt-1 text-xs text-muted">
                    <span className="tabular-nums">{row.activeCount}</span> active ·{" "}
                    <span className="tabular-nums">{row.createdInWindow}</span> new ({days}d)
                  </p>
                </li>
              ))}
          </ul>

          <section className="hidden overflow-x-auto rounded-xl border border-[var(--admin-border)] md:block">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="border-b border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Stage</th>
                  <th className="px-4 py-3 font-medium tabular-nums">Active</th>
                  <th className="px-4 py-3 font-medium tabular-nums">New ({days}d)</th>
                </tr>
              </thead>
              <tbody>
                {report.stages
                  .filter((row) => row.activeCount > 0 || row.createdInWindow > 0)
                  .map((row) => (
                    <tr
                      key={row.stage}
                      className="border-b border-[var(--admin-border)] last:border-0"
                    >
                      <td className="px-4 py-2.5">{row.label}</td>
                      <td className="px-4 py-2.5 tabular-nums">{row.activeCount}</td>
                      <td className="px-4 py-2.5 tabular-nums">{row.createdInWindow}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>

          {report.sources.length > 0 ? (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">New by source ({days}d)</h2>
              <ul className="flex flex-wrap gap-2">
                {report.sources.map((row) => (
                  <li
                    key={row.source}
                    className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{row.source}</span>
                    <span className="ml-2 tabular-nums text-muted">{row.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <p className="text-xs text-muted">
            <Link href="/admin/crm" className="text-accent hover:underline">
              Open CRM
            </Link>{" "}
            · Active counts should match the pipeline board (excluding lost / not a fit).
          </p>
        </>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}