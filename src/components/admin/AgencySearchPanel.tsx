"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { AgencySearchHit, AgencySearchHitKind } from "@/lib/admin/agency-search";
import { ADMIN_INPUT } from "@/lib/ui/admin";

const KIND_LABELS: Record<AgencySearchHitKind, string> = {
  opportunity: "CRM",
  lead: "Growth lead",
  payment_link: "Invoice",
  project: "Project",
  agreement: "Agreement",
};

export function AgencySearchPanel({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [hits, setHits] = useState<AgencySearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setHits([]);
      setMessage(trimmed.length === 0 ? null : "Type at least 2 characters.");
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(trimmed)}`);
      if (!res.ok) throw new Error("Search failed");
      const data = (await res.json()) as { hits: AgencySearchHit[] };
      setHits(data.hits);
      if (data.hits.length === 0) setMessage("No matches.");
    } catch {
      setMessage("Search failed. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void runSearch(query);
    }, 300);
    return () => clearTimeout(t);
  }, [query, runSearch]);

  const grouped = hits.reduce<Record<AgencySearchHitKind, AgencySearchHit[]>>(
    (acc, hit) => {
      acc[hit.kind] = acc[hit.kind] ?? [];
      acc[hit.kind]!.push(hit);
      return acc;
    },
    {} as Record<AgencySearchHitKind, AgencySearchHit[]>,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-12">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Search agency</h1>
        <p className="mt-1 text-sm text-muted">
          CRM, Growth leads, invoices, projects, and agreements.
        </p>
      </header>

      <input
        type="search"
        autoFocus
        placeholder="Customer name, company, invoice #…"
        className={`${ADMIN_INPUT} w-full`}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search"
      />

      {loading ? <p className="text-sm text-muted">Searching…</p> : null}
      {message ? <p className="text-sm text-muted">{message}</p> : null}

      {(
        [
          "opportunity",
          "lead",
          "payment_link",
          "project",
          "agreement",
        ] as AgencySearchHitKind[]
      )
        .filter((kind) => grouped[kind]?.length)
        .map((kind) => (
        <section key={kind} className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
            {KIND_LABELS[kind]}
          </h2>
          <ul className="divide-y divide-[var(--admin-border)] rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            {grouped[kind]!.map((hit) => (
              <li key={`${hit.kind}-${hit.id}`}>
                <Link
                  href={hit.href}
                  className="flex flex-col gap-0.5 px-4 py-3 text-sm hover:bg-[var(--admin-surface-hover)]"
                >
                  <span className="font-medium text-foreground">{hit.title}</span>
                  <span className="text-xs text-muted">{hit.subtitle}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}