import type { MouseEvent } from "react";
import { isDirectPostUrl } from "@/lib/growth/post-url";
import type { LeadPlatform } from "@/lib/growth/types";

function articleLinkLabel(
  platform: LeadPlatform | null | undefined,
  href: string,
  variant: "post" | "job",
): string {
  if (variant === "job") {
    if (platform === "linkedin") return "View job on LinkedIn";
    return "View job posting";
  }
  if (!isDirectPostUrl(platform, href)) {
    if (platform === "linkedin") return "View author on LinkedIn";
    if (platform === "x") return "View author on X";
    if (platform === "instagram") return "View on Instagram";
    return "View author";
  }
  if (platform === "linkedin") return "View article on LinkedIn";
  if (platform === "x") return "View article on X";
  if (platform === "instagram") return "View on Instagram";
  return "View article";
}

type GrowthArticleLinkProps = {
  href: string;
  platform?: LeadPlatform | null;
  /** Job leads use posting wording (LinkedIn-only Connect is enough). */
  variant?: "post" | "job";
  className?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export function GrowthArticleLink({
  href,
  platform,
  variant = "post",
  className = "text-xs font-medium text-accent hover:underline",
  onClick,
}: GrowthArticleLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={onClick}
    >
      {articleLinkLabel(platform, href, variant)}
    </a>
  );
}
