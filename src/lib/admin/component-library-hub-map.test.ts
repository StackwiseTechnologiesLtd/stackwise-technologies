import { describe, expect, it } from "vitest";
import { INGOT_COMPONENT_ENTRIES } from "./ingot-component-index";
import { INGOT_SLUG_HUB, STACKWISE_SLUG_HUB } from "./component-library-hub-map";
import { STACKWISE_COMPONENT_ENTRIES } from "./stackwise-component-catalog";

describe("component library hub maps", () => {
  it("maps every vendored Loopo slug to a hub", () => {
    for (const entry of INGOT_COMPONENT_ENTRIES) {
      expect(INGOT_SLUG_HUB[entry.slug], entry.slug).toBeTruthy();
    }
  });

  it("maps every Stackwise gallery slug to a hub", () => {
    for (const entry of STACKWISE_COMPONENT_ENTRIES) {
      expect(STACKWISE_SLUG_HUB[entry.slug], entry.slug).toBeTruthy();
    }
  });
});