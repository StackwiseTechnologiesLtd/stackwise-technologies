"use client";

import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { leadSourceBadgeLabel } from "@/components/admin/growth/GrowthLeadSourceFilter";
import { scoreBadgeClass } from "@/components/admin/growth/GrowthScoreFilter";
import { crmStageLabels, type CrmOpportunity } from "@/lib/crm/types";
import { formatShortRelativeTime } from "@/lib/format-relative-time";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { crmOpportunitiesQuery, type CrmSavedViewId } from "@/lib/crm/saved-views";
import { useCallback, useState } from "react";

export function CrmRecordTable({
  listQuery,
  savedView = "all",
  onSelectOpportunity,
}: {
  listQuery?: string;
  savedView?: CrmSavedViewId;
  onSelectOpportunity?: (id: string) => void;
} = {}) {
  const [items, setItems] = useState<CrmOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/crm/opportunities${listQuery ?? crmOpportunitiesQuery(savedView)}`,
      );
      if (!res.ok) throw new Error("Could not load opportunities");
      const json = (await res.json()) as { opportunities: CrmOpportunity[] };
      setItems(json.opportunities);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [listQuery, savedView]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  if (loading && items.length === 0) {
    return <p className="text-sm text-muted">Loading list…</p>;
  }

  if (error) {
    return <p className="text-sm text-amber-200/90">{error}</p>;
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted">
        No qualified opportunities. Use the board view or sync from Growth.
      </p>
    );
  }

  return (
    <AdminDataTable
      rows={items}
      rowKey={(opp) => opp.id}
      searchPlaceholder="Search opportunities"
      onRefresh={load}
      defaultOrderBy="updated"
      defaultOrder="desc"
      minWidth="640px"
      searchText={(opp) => `${opp.name} ${crmStageLabels[opp.stage]} ${opp.leadSource ?? ""}`}
      columns={[
        {
          id: "name",
          label: "Name",
          sortValue: (opp) => opp.name,
          className: "max-w-[16rem]",
          render: (opp) => (
            <button
              type="button"
              onClick={() => onSelectOpportunity?.(opp.id)}
              className="line-clamp-2 break-words text-left font-medium text-accent hover:underline"
              title={opp.name}
            >
              {opp.name}
            </button>
          ),
        },
        {
          id: "stage",
          label: "Stage",
          sortValue: (opp) => crmStageLabels[opp.stage],
          render: (opp) => <span className="whitespace-nowrap text-muted">{crmStageLabels[opp.stage]}</span>,
        },
        {
          id: "fit",
          label: "Fit",
          sortValue: (opp) => opp.fitScore,
          render: (opp) => (
            <span className={`inline-flex rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ring-1 ${scoreBadgeClass(opp.fitScore)}`}>
              {opp.fitScore}%
            </span>
          ),
        },
        {
          id: "source",
          label: "Source",
          sortValue: (opp) => opp.leadSource ?? "",
          render: (opp) => (
            <span className="whitespace-nowrap text-muted">
              {opp.leadSource ? leadSourceBadgeLabel(opp.leadSource) : "—"}
            </span>
          ),
        },
        {
          id: "updated",
          label: "Updated",
          sortValue: (opp) => opp.updatedAt,
          render: (opp) => (
            <span className="whitespace-nowrap tabular-nums text-muted">{formatShortRelativeTime(opp.updatedAt)}</span>
          ),
        },
      ]}
    />
  );
}
