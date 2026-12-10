import { describe, expect, it } from "vitest";
import { INGOT_COMPONENT_ENTRIES } from "./ingot-component-index";
import { INGOT_SLUG_HUB, SWDS_SLUG_HUB } from "./component-library-hub-map";
import { SWDS_COMPONENT_ENTRIES } from "./swds-catalog";

describe("component library hub maps", () => {
  it("maps every vendored Loopo slug to a hub", () => {
    for (const entry of INGOT_COMPONENT_ENTRIES) {
      expect(INGOT_SLUG_HUB[entry.slug], entry.slug).toBeTruthy();
    }
  });

  it("maps every SWDS slug to a hub", () => {
    for (const entry of SWDS_COMPONENT_ENTRIES) {
      expect(SWDS_SLUG_HUB[entry.slug], entry.slug).toBeTruthy();
    }
  });
});