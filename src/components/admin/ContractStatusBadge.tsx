import type { ContractStatus } from "@/lib/contracts/types";
import { contractBucket, contractStatusLabel } from "@/lib/contracts/types";

const dots: Record<ReturnType<typeof contractBucket>, string> = {
  active: "bg-emerald-400",
  awaiting: "bg-sky-400",
  draft: "bg-zinc-400",
  ended: "bg-zinc-500",
};

export function ContractStatusBadge({ status }: { status: ContractStatus }) {
  const bucket = contractBucket(status);
  const failed = status === "GENERATION_FAILED";
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-[var(--admin-border)] bg-[var(--admin-canvas)] px-2 py-0.5 text-xs text-foreground">
      <span
        aria-hidden
        className={`size-1.5 shrink-0 rounded-full ${failed ? "bg-red-400" : dots[bucket]}`}
      />
      {contractStatusLabel(status)}
    </span>
  );
}
