import type { IntegrationAppMark as MarkId } from "@/lib/admin/integration-catalog";

export function IntegrationAppMark({ mark }: { mark: MarkId }) {
  const box =
    "grid size-9 shrink-0 place-items-center rounded-lg text-sm font-semibold text-white";
  if (mark === "slack") {
    return (
      <span className={`${box} bg-[#4A154B]`} aria-hidden>
        <svg viewBox="0 0 24 24" className="size-5">
          <path fill="#E01E5A" d="M6 15a2 2 0 1 1-2-2h2v2z" />
          <path fill="#E01E5A" d="M7 15a2 2 0 0 1 2-2h2v6a2 2 0 1 1-4 0v-4z" />
          <path fill="#36C5F0" d="M9 6a2 2 0 1 1 2-2v2H9z" />
          <path fill="#36C5F0" d="M9 7a2 2 0 0 1 2 2v2H5a2 2 0 1 1 0-4h4z" />
          <path fill="#2EB67D" d="M18 9a2 2 0 1 1 2 2h-2V9z" />
          <path fill="#2EB67D" d="M17 9a2 2 0 0 1-2 2H13V5a2 2 0 1 1 4 0v4z" />
          <path fill="#ECB22E" d="M15 18a2 2 0 1 1-2 2v-2h2z" />
          <path fill="#ECB22E" d="M15 17a2 2 0 0 1-2-2v-2h6a2 2 0 1 1 0 4h-4z" />
        </svg>
      </span>
    );
  }
  if (mark === "paystack") {
    return <span className={`${box} bg-[#00C3F7] text-[#041E37]`}>P</span>;
  }
  if (mark === "instagram") {
    return (
      <span
        className={box}
        style={{ background: "linear-gradient(135deg,#f9ce34,#ee2a7b 55%,#6228d7)" }}
        aria-hidden
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="white" strokeWidth="1.8">
          <rect x="4" y="4" width="16" height="16" rx="5" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
      </span>
    );
  }
  if (mark === "linkedin") {
    return <span className={`${box} bg-[#0A66C2] text-[13px]`}>in</span>;
  }
  if (mark === "x") {
    return <span className={`${box} bg-black ring-1 ring-white/15`}>𝕏</span>;
  }
  if (mark === "firecrawl") {
    return <span className={`${box} bg-[#f97316]`}>F</span>;
  }
  if (mark === "huginn") {
    return <span className={`${box} bg-[#7c3aed]`}>H</span>;
  }
  if (mark === "crm") {
    return <span className={`${box} bg-[var(--accent)] text-white`}>CRM</span>;
  }
  return <span className={`${box} bg-[#16a34a]`}>fh</span>;
}