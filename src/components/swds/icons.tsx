export type SwdsIconName = "chart-bars" | "activity" | "layers";

export function SwdsIcon({ name, size = 16, className = "" }: { name: SwdsIconName; size?: number; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (name === "chart-bars") {
    return (
      <svg {...common}>
        <path d="M5 19V11" />
        <path d="M10 19V6" />
        <path d="M15 19V14" />
        <path d="M20 19V4" />
      </svg>
    );
  }

  if (name === "activity") {
    return (
      <svg {...common}>
        <path d="M4 13h4l2.5-6 3 12 2.5-6H20" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M4 9l8-4 8 4-8 4-8-4z" />
      <path d="M4 14l8 4 8-4" />
    </svg>
  );
}