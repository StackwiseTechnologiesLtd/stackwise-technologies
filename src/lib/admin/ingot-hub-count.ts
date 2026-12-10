import { INGOT_COMPONENT_ENTRIES } from "./ingot-component-index";
import { countByHub, ingotEntryHub } from "./component-library-hub-map";
import type { ComponentLibraryHub } from "./component-library-nav";

export function ingotComponentHubCount(hub: ComponentLibraryHub): number {
  return countByHub(
    INGOT_COMPONENT_ENTRIES.map((e) => e.slug),
    ingotEntryHub,
    hub,
  );
}