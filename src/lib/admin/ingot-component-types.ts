export type IngotComponentCategory =
  | "all"
  | "foundations"
  | "primitives"
  | "overlays"
  | "charts"
  | "dashboard-blocks"
  | "navigation";

export type IngotComponentEntry = {
  slug: string;
  title: string;
  description: string;
  category: Exclude<IngotComponentCategory, "all">;
  tier: "free" | "pro";
  system: string;
};