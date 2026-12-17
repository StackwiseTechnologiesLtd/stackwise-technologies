"use client";

import { CrmOpportunityModal } from "@/components/admin/crm/CrmOpportunityModal";
import { CrmPipelineBoard } from "@/components/admin/crm/CrmPipelineBoard";
import { CrmRecordTable } from "@/components/admin/crm/CrmRecordTable";
import { CrmSavedViewTabs } from "@/components/admin/crm/CrmSavedViewTabs";
import {
  GrowthLeadSourceFilter,
  type LeadSourceFilter,
} from "@/components/admin/growth/GrowthLeadSourceFilter";
import { crmOpportunitiesQuery, type CrmSavedViewId } from "@/lib/crm/saved-views";
import type { LeadSource } from "@/lib/growth/types";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

type CrmView = "board" | "table";

function leadSourceFromFilter(filter: LeadSourceFilter): LeadSource | null {
  return filter === "all" ? null : filter;
}

export function CrmWorkspace({
  initialOpportunityId = null,
  initialSavedView = "all",
  initialLeadSource = null,
}: {
  initialOpportunityId?: string | null;
  initialSavedView?: CrmSavedViewId;
  initialLeadSource?: LeadSource | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [view, setView] = useState<CrmView>("board");
  const [savedView, setSavedView] = useState<CrmSavedViewId>(initialSavedView);
  const [leadSourceFilter, setLeadSourceFilter] = useState<LeadSourceFilter>(
    initialLeadSource ?? "all",
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    initialOpportunityId,
  );
  const [listVersion, setListVersion] = useState(0);

  const leadSource = useMemo(
    () => leadSourceFromFilter(leadSourceFilter),
    [leadSourceFilter],
  );

  const listQuery = useMemo(
    () => crmOpportunitiesQuery(savedView, leadSource),
    [savedView, leadSource],
  );

  const syncUrl = useCallback(
    (nextView: CrmSavedViewId, nextLead: LeadSourceFilter) => {
      const params = new URLSearchParams(searchParams.toString());
      if (nextView === "all") params.delete("view");
      else params.set("view", nextView);
      const src = leadSourceFromFilter(nextLead);
      if (src) params.set("leadSource", src);
      else params.delete("leadSource");
      const q = params.toString();
      router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const onSavedViewChange = useCallback(
    (next: CrmSavedViewId) => {
      setSavedView(next);
      syncUrl(next, leadSourceFilter);
    },
    [leadSourceFilter, syncUrl],
  );

  const onLeadSourceChange = useCallback(
    (next: LeadSourceFilter) => {
      setLeadSourceFilter(next);
      syncUrl(savedView, next);
    },
    [savedView, syncUrl],
  );

  const bumpList = useCallback(() => {
    setListVersion((v) => v + 1);
  }, []);

  return (
    <div className="space-y-4">
      <CrmSavedViewTabs value={savedView} onChange={onSavedViewChange} />
      <GrowthLeadSourceFilter
        value={leadSourceFilter}
        onChange={onLeadSourceChange}
      />
      <div
        className="flex w-full rounded-lg border border-line bg-black/30 p-0.5 sm:inline-flex sm:w-auto"
        role="tablist"
        aria-label="CRM view"
      >
        {(
          [
            { id: "board" as const, label: "Board" },
            { id: "table" as const, label: "Table" },
          ] as const
        ).map((tab) => {
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`min-h-10 flex-1 touch-manipulation rounded-md px-3 py-2 text-xs font-medium transition-colors sm:min-h-0 sm:flex-none sm:py-1.5 ${
                active
                  ? "bg-accent/20 text-accent ring-1 ring-accent/40"
                  : "text-muted hover:text-foreground"
              }`}
              onClick={() => setView(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {view === "board" ? (
        <CrmPipelineBoard
          key={`board-${listVersion}-${savedView}-${leadSource ?? ""}`}
          listQuery={listQuery}
          savedView={savedView}
          onSelectOpportunity={setSelectedId}
          onStageChanged={bumpList}
        />
      ) : (
        <CrmRecordTable
          key={`table-${listVersion}-${savedView}-${leadSource ?? ""}`}
          listQuery={listQuery}
          savedView={savedView}
          onSelectOpportunity={setSelectedId}
        />
      )}

      <CrmOpportunityModal
        opportunityId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={bumpList}
      />
    </div>
  );
}