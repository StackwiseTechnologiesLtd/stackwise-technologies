import type { AgencyAttentionItem } from "@/lib/admin/agency-attention";
import { isCalComApiConfigured } from "@/lib/integrations/cal-com";

export type CalComKeyExpiryState = {
  expiresAt: Date | null;
  daysLeft: number | null;
  level: "none" | "notice" | "warn" | "urgent" | "expired";
  message: string | null;
};

const NOTICE_DAYS = 30;
const WARN_DAYS = 14;
const URGENT_DAYS = 7;

export function parseCalComKeyExpiresAt(): Date | null {
  const raw = process.env.CAL_COM_API_KEY_EXPIRES_AT?.trim();
  if (!raw) return null;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59:59.999Z` : raw;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms);
}

export function getCalComKeyExpiryState(now = new Date()): CalComKeyExpiryState {
  if (!isCalComApiConfigured()) {
    return { expiresAt: null, daysLeft: null, level: "none", message: null };
  }
  const expiresAt = parseCalComKeyExpiresAt();
  if (!expiresAt) {
    return {
      expiresAt: null,
      daysLeft: null,
      level: "none",
      message:
        "Set CAL_COM_API_KEY_EXPIRES_AT (YYYY-MM-DD) so Marc can remind you before the Cal.com key expires.",
    };
  }
  const msLeft = expiresAt.getTime() - now.getTime();
  const daysLeft = Math.ceil(msLeft / 86_400_000);
  const dateLabel = expiresAt.toISOString().slice(0, 10);

  if (daysLeft < 0) {
    return {
      expiresAt,
      daysLeft,
      level: "expired",
      message: `Cal.com API key expired ${dateLabel} — rotate in Cal.com → Settings → Security and update CAL_COM_API_KEY + cf secrets.`,
    };
  }
  if (daysLeft <= URGENT_DAYS) {
    return {
      expiresAt,
      daysLeft,
      level: "urgent",
      message: `Cal.com API key expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"} (${dateLabel}). Rotate and refresh CAL_COM_API_KEY.`,
    };
  }
  if (daysLeft <= WARN_DAYS) {
    return {
      expiresAt,
      daysLeft,
      level: "warn",
      message: `Cal.com API key expires in ${daysLeft} days (${dateLabel}). Plan a rotation soon.`,
    };
  }
  if (daysLeft <= NOTICE_DAYS) {
    return {
      expiresAt,
      daysLeft,
      level: "notice",
      message: `Cal.com API key expires ${dateLabel} (${daysLeft} days).`,
    };
  }
  return { expiresAt, daysLeft, level: "none", message: null };
}

export function getCalComKeyExpiryAttention(): AgencyAttentionItem | null {
  const state = getCalComKeyExpiryState();
  if (state.level === "none" || !state.message) {
    if (state.level === "none" && state.message && isCalComApiConfigured()) {
      return {
        label: state.message,
        href: "/admin/integrations",
        tone: "default",
      };
    }
    return null;
  }
  const tone =
    state.level === "expired" || state.level === "urgent"
      ? "danger"
      : state.level === "warn"
        ? "warn"
        : "default";
  return {
    label: state.message,
    href: "https://cal.com/settings/developer/api-keys",
    tone,
  };
}