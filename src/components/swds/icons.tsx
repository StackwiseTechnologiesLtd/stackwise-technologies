export type SwdsIconName = "chart-bars" | "activity" | "layers";

const PATHS: Record<SwdsIconName, string> = {
  "chart-bars":
    "M4 18V10M9 18V6M14 18V14M19 18V4",
  activity: "M4 12h4l2-5 4 10 2-5h4",
  layers: "M4 8l8-4 8 4-8 4-8-4zm0 6l8 4 8-4",
};

export function SwdsIcon({ name, size = 16, className = "" }: { name: SwdsIconName; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}