"use client";

import { useState, type ReactNode } from "react";

import "./user-profile-menu.css";

export type ProfileTheme = "light" | "dark";

export type UserProfileMenuItemId =
  | "profile"
  | "preferences"
  | "shortcuts"
  | "help"
  | "logout";

export type UserProfileMenuProps = {
  name?: string;
  email?: string;
  /** Folk / Ink avatar image URL (e.g. from `userAvatarUrl`). */
  avatarSrc?: string;
  initials?: string;
  roleLabel?: string;
  activeItemId?: UserProfileMenuItemId;
  theme?: ProfileTheme;
  onThemeChange?: (theme: ProfileTheme) => void;
  onItemSelect?: (id: UserProfileMenuItemId) => void;
  className?: string;
};

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function UserProfileMenu({
  name = "Sam Carter",
  email = "sam@ledgerly.com",
  avatarSrc,
  initials: initialsProp,
  roleLabel = "Admin",
  activeItemId: activeProp = "preferences",
  theme: themeProp = "light",
  onThemeChange,
  onItemSelect,
  className = "",
}: UserProfileMenuProps) {
  const [activeItemId, setActiveItemId] = useState<UserProfileMenuItemId>(activeProp);
  const [theme, setTheme] = useState<ProfileTheme>(themeProp);
  const avatarLabel = initialsProp ?? initialsFromName(name);
  const themeControlled = onThemeChange != null;
  const active = activeItemId;
  const currentTheme = themeControlled ? themeProp : theme;

  function select(id: UserProfileMenuItemId) {
    if (id !== "logout") setActiveItemId(id);
    onItemSelect?.(id);
  }

  function setProfileTheme(next: ProfileTheme) {
    if (!themeControlled) setTheme(next);
    onThemeChange?.(next);
  }

  return (
    <nav className={`sw-profile-menu ${className}`.trim()} aria-label="Account menu">
      <header className="flex items-start gap-3 border-b border-[var(--admin-border)] px-4 py-3.5">
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt=""
            width={40}
            height={40}
            className="sw-profile-menu-avatar sw-profile-menu-avatar-img"
            decoding="async"
          />
        ) : (
          <span className="sw-profile-menu-avatar" aria-hidden>
            {avatarLabel}
          </span>
        )}
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate text-sm font-semibold text-foreground">{name}</p>
          <p className="truncate text-xs text-muted">{email}</p>
        </div>
        {roleLabel ? <span className="sw-profile-menu-role shrink-0">{roleLabel}</span> : null}
      </header>

      <div className="space-y-0.5 px-2 py-2">
        <MenuRow
          id="profile"
          label="Profile"
          active={active === "profile"}
          icon={<UserIcon />}
          onSelect={() => select("profile")}
        />
        <MenuRow
          id="preferences"
          label="Preferences"
          active={active === "preferences"}
          icon={<GearIcon />}
          onSelect={() => select("preferences")}
        />
        <MenuRow
          id="shortcuts"
          label="Keyboard shortcuts"
          active={active === "shortcuts"}
          icon={<KeyboardIcon />}
          trailing={<span className="sw-profile-menu-kbd">?</span>}
          onSelect={() => select("shortcuts")}
        />
        <div className="sw-profile-menu-item">
          <span className="sw-profile-menu-item-icon">
            <SunIcon />
          </span>
          <span className="min-w-0 flex-1 truncate">Theme</span>
          <span className="sw-profile-menu-theme" role="group" aria-label="Theme">
            <button
              type="button"
              className="sw-profile-menu-theme-btn"
              data-active={currentTheme === "light"}
              onClick={() => setProfileTheme("light")}
            >
              Light
            </button>
            <button
              type="button"
              className="sw-profile-menu-theme-btn"
              data-active={currentTheme === "dark"}
              onClick={() => setProfileTheme("dark")}
            >
              Dark
            </button>
          </span>
        </div>
        <MenuRow
          id="help"
          label="Help & docs"
          active={active === "help"}
          icon={<HelpIcon />}
          trailing={<ChevronRightIcon className="sw-profile-menu-chevron size-4" />}
          onSelect={() => select("help")}
        />
      </div>

      <div className="border-t border-[var(--admin-border)] px-2 py-2">
        <button type="button" className="sw-profile-menu-item sw-profile-menu-logout" onClick={() => select("logout")}>
          <span className="sw-profile-menu-item-icon">
            <LogoutIcon />
          </span>
          Log out
        </button>
      </div>
    </nav>
  );
}

function MenuRow({
  label,
  active,
  icon,
  trailing,
  onSelect,
}: {
  id: string;
  label: string;
  active: boolean;
  icon: ReactNode;
  trailing?: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <button type="button" className="sw-profile-menu-item" data-active={active} onClick={onSelect}>
      <span className="sw-profile-menu-item-icon">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
    </button>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <circle cx="8" cy="5.25" r="2.25" />
      <path d="M3.75 13.25c0-2.35 1.9-3.75 4.25-3.75s4.25 1.4 4.25 3.75" strokeLinecap="round" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="8" cy="8" r="2" />
      <path
        d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.46 3.46l1.06 1.06M11.48 11.48l1.06 1.06M3.46 12.54l1.06-1.06M11.48 4.52l1.06-1.06"
        strokeLinecap="round"
      />
    </svg>
  );
}

function KeyboardIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <rect x="2" y="4.5" width="12" height="7" rx="1.25" />
      <path d="M4.25 7.25h.5M6.5 7.25h.5M8.75 7.25h.5M11 7.25h.5M5 9.5h6" strokeLinecap="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="8" cy="8" r="2.5" />
      <path d="M8 2v1.25M8 12.75V14M2 8h1.25M12.75 8H14M4.1 4.1l.88.88M11.02 11.02l.88.88M4.1 11.9l.88-.88M11.02 4.98l.88-.88" strokeLinecap="round" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M6.35 6.15A1.85 1.85 0 0 1 10 6.5c0 1.15-.95 1.55-1.35 1.85-.35.25-.65.55-.65 1" strokeLinecap="round" />
      <circle cx="8" cy="11.35" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M6.25 2.75h4.5a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1h-4.5" strokeLinecap="round" />
      <path d="M9.25 8H2.75M7.25 5.5 9.75 8l-2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronRightIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}