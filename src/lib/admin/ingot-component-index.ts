import { INGOT_COMPONENT_EXTRA } from "./ingot-component-extra";
import {
  INGOT_COMPONENT_CATEGORIES,
  INGOT_COMPONENT_ENTRIES as INGOT_COMPONENT_ENTRIES_FREE,
} from "./ingot-component-catalog";
import type { IngotComponentCategory, IngotComponentEntry } from "./ingot-component-types";

export type { IngotComponentCategory, IngotComponentEntry };
export { INGOT_COMPONENT_CATEGORIES };

export const INGOT_COMPONENT_ENTRIES: IngotComponentEntry[] = [
  ...INGOT_COMPONENT_ENTRIES_FREE,
  ...INGOT_COMPONENT_EXTRA,
];

export function ingotComponentCount(category: IngotComponentCategory): number {
  if (category === "all") return INGOT_COMPONENT_ENTRIES.length;
  return INGOT_COMPONENT_ENTRIES.filter((e) => e.category === category).length;
}