import "server-only";

import {
  buildAgencyAttentionItems,
  type AgencyAttentionItem,
} from "@/lib/admin/agency-attention";
import { getAgencyOverview } from "@/lib/admin/agency-overview";

export async function loadAgencyAttentionItems(
  limit?: number,
): Promise<AgencyAttentionItem[]> {
  const overview = await getAgencyOverview();
  const items = buildAgencyAttentionItems(overview);
  if (limit != null && limit > 0) return items.slice(0, limit);
  return items;
}